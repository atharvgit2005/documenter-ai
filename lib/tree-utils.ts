
export interface TreeNode {
    name: string;
    path: string;
    type: 'file' | 'folder';
    children?: TreeNode[];
}

interface DocFile {
    name: string;
    path: string;
}

export function buildFileTree(files: DocFile[]): TreeNode[] {
    const root: TreeNode[] = [];
    const map: { [key: string]: TreeNode } = {};

    // Sort files by path to ensure folders are created before files if possible, 
    // or just to have deterministic order.
    const sortedFiles = [...files].sort((a, b) => a.path.localeCompare(b.path));

    for (const file of sortedFiles) {
        const parts = file.path.split('/');
        let currentLevel = root;
        let currentPath = "";

        for (let i = 0; i < parts.length; i++) {
            const part = parts[i];
            const isFile = i === parts.length - 1;
            currentPath = currentPath ? `${currentPath}/${part}` : part;

            // Check if node exists at this level
            let existingNode = currentLevel.find(n => n.name === part);

            if (existingNode) {
                // If it's a folder, traverse down
                if (existingNode.type === 'folder' && existingNode.children) {
                    currentLevel = existingNode.children;
                }
            } else {
                // Create new node
                const newNode: TreeNode = {
                    name: part,
                    path: currentPath,
                    type: isFile ? 'file' : 'folder',
                    children: isFile ? undefined : []
                };

                currentLevel.push(newNode);

                // If folder, set currentLevel to its children for next iteration
                if (!isFile && newNode.children) {
                    currentLevel = newNode.children;
                }
            }
        }
    }

    // Sort folders first, then files
    const sortNodes = (nodes: TreeNode[]) => {
        nodes.sort((a, b) => {
            if (a.type === b.type) return a.name.localeCompare(b.name);
            return a.type === 'folder' ? -1 : 1;
        });
        nodes.forEach(node => {
            if (node.children) sortNodes(node.children);
        });
    };

    sortNodes(root);
    return root;
}
