"use client";

import { useEffect, useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { ChatInterface } from "@/components/ChatInterface";
import { TerminalPanel } from "@/components/TerminalPanel";
import { FileViewer } from "@/components/FileViewer";
import { CommandMenu } from "@/components/CommandMenu";
import { SettingsDialog, AppConfig } from "@/components/SettingsDialog";

interface DocFile {
  name: string;
  path: string;
  content?: string;
}

interface DocToolCall {
  name: string;
  args: {
    filePath: string;
    content?: string;
  };
}

interface Message {
  role: 'user' | 'model';
  content?: string;
  toolCall?: DocToolCall;
}

export default function Home() {
  const [files, setFiles] = useState<DocFile[]>([]);
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [isLoadingFiles, setIsLoadingFiles] = useState(true);

  const [messages, setMessages] = useState<Message[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);

  const [config, setConfig] = useState<AppConfig | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Terminal State
  const [logs, setLogs] = useState<string[]>([]);
  const [isTerminalOpen, setIsTerminalOpen] = useState(false);

  const addLog = (msg: string) => {
    setLogs(prev => [...prev, `${new Date().toLocaleTimeString()} - ${msg}`]);
    setIsTerminalOpen(true);
  };

  // Load Config on Mount & Handle OAuth Callback
  useEffect(() => {
    // Check for URL params first
    const params = new URLSearchParams(window.location.search);
    const token = params.get('github_token');
    const username = params.get('username');
    const loginSuccess = params.get('login_success');

    const stored = localStorage.getItem("documenter_config");
    let currentConfig: AppConfig | null = stored ? JSON.parse(stored) : null;

    if (token) {
      // We have a new token from OAuth!
      currentConfig = {
        geminiKey: currentConfig?.geminiKey || '', // Preserve existing
        githubToken: token,
        githubRepo: currentConfig?.githubRepo || ''
      };
      localStorage.setItem("documenter_config", JSON.stringify(currentConfig));
      setConfig(currentConfig);

      // Clean URL
      window.history.replaceState({}, document.title, "/");
      addLog(`Successfully logged in as ${username || 'GitHub User'}`);
    } else if (stored) {
      setConfig(JSON.parse(stored));
    } else {
      setSettingsOpen(true);
    }

    if (params.get('error')) {
      addLog(`❌ Auth Error: ${params.get('error')}`);
      window.history.replaceState({}, document.title, "/");
    }
  }, []);

  // Reload files when config changes
  useEffect(() => {
    if (config) {
      setFiles([]); // Clear existing files to show loading state
      loadFiles();
    }
  }, [config]);

  // Load files
  const loadFiles = () => {
    if (!config) return;

    console.log("LoadFiles Config:", config.githubRepo, "Token Length:", config.githubToken?.length);

    // Prepare headers
    const headers: HeadersInit = {
      'x-gemini-key': config.geminiKey,
      'x-github-repo': config.githubRepo
    };

    // Only attach manual token if it exists (otherwise use cookie)
    if (config.githubToken) {
      headers['x-github-token'] = config.githubToken.trim();
    }

    setIsLoadingFiles(true);
    fetch('/api/read-docs', {
      headers
    })
      .then(res => res.json())
      .then(data => {
        if (data.files) {
          setFiles(data.files);
        }
      })
      .catch(err => console.error(err))
      .finally(() => setIsLoadingFiles(false));
  };


  const handleSendMessage = async (content: string) => {
    if (!config) return;
    const newMessage: Message = { role: 'user', content };
    setMessages(prev => [...prev, newMessage]);
    setIsSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-gemini-key': config.geminiKey,
          'x-github-token': config.githubToken,
          'x-github-repo': config.githubRepo
        },
        body: JSON.stringify({
          messages: [...messages, newMessage]
        })
      });

      const data = await res.json();

      if (res.ok) {
        setMessages(prev => [...prev, data]);
      } else {
        setMessages(prev => [...prev, { role: 'model', content: `Error: ${data.error || 'Something went wrong.'}` }]);
      }

    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', content: 'Network error. Please check your connection.' }]);
    } finally {
      setIsSending(false);
    }
  };

  const handleApproveTool = async (toolCall: DocToolCall) => {
    if (!config) return;
    addLog(`Processing ${toolCall.name} on ${toolCall.args.filePath}...`);
    try {
      const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
      const promptText = lastUserMsg?.content || "Unknown Prompt";

      let endpoint = '/api/write-doc';
      if (toolCall.name === 'delete_file') {
        endpoint = '/api/delete-doc';
      }

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-gemini-key': config.geminiKey,
          'x-github-token': config.githubToken,
          'x-github-repo': config.githubRepo
        },
        body: JSON.stringify({
          ...toolCall.args,
          prompt: promptText
        })
      });

      const data = await res.json();

      if (res.ok) {
        addLog(`Successfully processed ${toolCall.args.filePath}`);
        const action = toolCall.name === 'delete_file' ? 'deleted' : 'saved';
        setMessages(prev => [...prev, { role: 'model', content: `✅ File ${action}: ${toolCall.args.filePath}` }]);
        loadFiles();
        // If deleted and currently selected, close viewer
        if (toolCall.name === 'delete_file' && selectedFile === toolCall.args.filePath) {
          setSelectedFile(null);
        }
      } else {
        addLog(`Error: ${data.error}`);
        setMessages(prev => [...prev, { role: 'model', content: `❌ Error: ${data.error}` }]);
      }
    } catch (e) {
      addLog(`Network error.`);
      setMessages(prev => [...prev, { role: 'model', content: `❌ Network error.` }]);
    }
  };

  // ... handleRejectTool ...
  const handleRejectTool = (toolCall: DocToolCall) => {
    addLog(`Rejected changes for ${toolCall.args.filePath}`);
    setMessages(prev => [...prev, { role: 'user', content: `I decided not to apply the changes to ${toolCall.args.filePath}.` }]);
  };


  const handleSyncToGithub = async () => {
    if (!config) {
      setSettingsOpen(true);
      return;
    }

    addLog("Initiating GitHub Sync...");
    try {
      const lastUserMsg = [...messages].reverse().find(m => m.role === 'user');
      const commitMsg = lastUserMsg
        ? `Update docs: ${lastUserMsg.content?.slice(0, 50)}${lastUserMsg.content && lastUserMsg.content.length > 50 ? '...' : ''}`
        : "Docs updated via Documenter";

      const res = await fetch('/api/github-sync', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-github-token': config.githubToken,
          'x-github-repo': config.githubRepo
        },
        body: JSON.stringify({ commitMessage: commitMsg })
      });
      const data = await res.json();

      if (res.ok) {
        addLog(`✅ GitHub Sync Complete! Commit: ${data.commitSha}`);
        setMessages(prev => [...prev, { role: 'model', content: `✅ Successfully synced to GitHub (Commit: ${data.commitSha.substring(0, 7)})` }]);
      } else {
        addLog(`❌ GitHub Sync Failed: ${data.error}`);
        setMessages(prev => [...prev, { role: 'model', content: `❌ GitHub Sync Failed: ${data.error}` }]);
      }
    } catch (e: any) {
      addLog(`❌ Sync Error: ${e.message}`);
      setMessages(prev => [...prev, { role: 'model', content: `❌ Network error during sync.` }]);
    }
  };

  return (
    <div className="flex h-screen overflow-hidden bg-background text-foreground">
      <Sidebar
        files={files}
        selectedFile={selectedFile}
        onSelectFile={setSelectedFile}
        isLoading={isLoadingFiles}
        currentRepo={config?.githubRepo}
        onSelectRepo={(repo) => {
          if (config) {
            const newConfig = { ...config, githubRepo: repo };
            setConfig(newConfig);
            localStorage.setItem("documenter_config", JSON.stringify(newConfig));
            addLog(`Switched repo to: ${repo}`);
          }
        }}
        onDeleteFile={async (path) => {
          await handleApproveTool({ name: 'delete_file', args: { filePath: path } });
        }}
      />
      <main className="flex-1 flex flex-col min-w-0">
        <div className="flex-1 overflow-hidden relative flex flex-col">
          {selectedFile && files.find(f => f.path === selectedFile) ? (
            <FileViewer
              file={files.find(f => f.path === selectedFile)!}
              onClose={() => setSelectedFile(null)}
              onDelete={async (path) => {
                await handleApproveTool({ name: 'delete_file', args: { filePath: path } });
              }}
              onSave={async (path, newContent) => {
                // Manually trigger update
                await handleApproveTool({
                  name: 'update_file',
                  args: { filePath: path, content: newContent }
                });
              }}
            />
          ) : (
            <ChatInterface
              messages={messages}
              files={files}
              onSendMessage={handleSendMessage}
              onApproveTool={handleApproveTool}
              onRejectTool={handleRejectTool}
              onSyncToGithub={handleSyncToGithub}
              isSending={isSending}
              onSettingsClick={() => setSettingsOpen(true)}
              isRemoteMode={!!config?.githubToken}
            />
          )}
        </div>
        <TerminalPanel
          logs={logs}
          isOpen={isTerminalOpen}
          onToggle={() => setIsTerminalOpen(!isTerminalOpen)}
          onClear={() => setLogs([])}
          onExecuteCommand={async (cmd) => {
            addLog(`> ${cmd}`);
            try {
              const res = await fetch('/api/terminal/execute', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ command: cmd })
              });
              const data = await res.json();
              if (data.error) {
                addLog(`Error: ${data.error}`);
              } else {
                addLog(data.output);
              }
            } catch (e) {
              addLog("Failed to execute command.");
            }
          }}
        />
      </main>
      <CommandMenu
        open={commandOpen}
        onOpenChange={setCommandOpen}
        files={files}
        onSelectFile={setSelectedFile}
        onSyncToGithub={handleSyncToGithub}
        onSettingsClick={() => setSettingsOpen(true)}
        onToggleTerminal={() => setIsTerminalOpen(prev => !prev)}
        onExportPDF={async () => {
          addLog("Generating High-Quality PDF via Anvil...");
          try {
            const res = await fetch('/api/generate-pdf', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-anvil-key': 'C4OTcQVPG56vcIgokOpTUQMKdwQa8GRb' // Updated Production Key
              },
              body: JSON.stringify({ files })
            });

            if (res.ok) {
              const blob = await res.blob();
              const url = window.URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = "documentation.pdf";
              document.body.appendChild(a);
              a.click();
              window.URL.revokeObjectURL(url);
              addLog("PDF Exported successfully!");
            } else {
              const err = await res.json();
              addLog(`PDF Generation Failed: ${err.error}`);
            }
          } catch (e: any) {
            console.error(e);
            addLog("Failed to generate PDF.");
          }
        }}
        onSummarizeDocs={() => {
          addLog("Generating Summary...");
          handleSendMessage("Please read all the current documentation files and generate a comprehensive summary of the project. Include an overview, key components, and any important setup or architectural details. Return the summary in markdown format.");
        }}
      />
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        onSave={setConfig}
      />
    </div>
  );
}
