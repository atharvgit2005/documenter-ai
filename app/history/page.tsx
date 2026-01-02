
import { getHistory } from '@/lib/history';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FileText, ArrowLeft, Clock } from 'lucide-react';
import Link from 'next/link';

export default function HistoryPage() {
    const history = getHistory().reverse(); // Show newest first

    return (
        <div className="min-h-screen bg-background text-foreground p-8">
            <div className="max-w-4xl mx-auto">
                <div className="mb-8 flex items-center gap-4">
                    <Link href="/" className="p-2 hover:bg-muted rounded-full transition-colors">
                        <ArrowLeft className="w-6 h-6" />
                    </Link>
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">Modification History</h1>
                        <p className="text-muted-foreground">Timeline of agentic changes to your documentation.</p>
                    </div>
                </div>

                <div className="relative border-l border-border ml-3 space-y-8">
                    {history.length === 0 && (
                        <div className="ml-8 text-muted-foreground italic">No history recorded yet.</div>
                    )}
                    {history.map((entry) => (
                        <div key={entry.id} className="relative ml-8">
                            <span className="absolute -left-[41px] top-1 flex h-6 w-6 items-center justify-center rounded-full bg-primary ring-4 ring-background">
                                <Clock className="h-3 w-3 text-primary-foreground" />
                            </span>
                            <Card className="border-border/50 bg-card/50 backdrop-blur">
                                <CardHeader>
                                    <div className="flex justify-between items-start">
                                        <div className="space-y-1">
                                            <CardTitle className="text-base font-medium flex items-center gap-2">
                                                <Badge variant="outline" className="text-primary border-primary/20">
                                                    {entry.action}
                                                </Badge>
                                                <span className="text-sm font-mono text-muted-foreground">{entry.fileChanged}</span>
                                            </CardTitle>
                                            <CardDescription className="text-xs">
                                                {new Date(entry.timestamp).toLocaleString()}
                                            </CardDescription>
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        <div>
                                            <h4 className="text-xs uppercase font-semibold text-muted-foreground mb-1">Prompt</h4>
                                            <div className="bg-muted/30 p-3 rounded-md text-sm italic">
                                                "{entry.prompt}"
                                            </div>
                                        </div>
                                        {entry.summary && (
                                            <div>
                                                <h4 className="text-xs uppercase font-semibold text-muted-foreground mb-1">Agent Summary</h4>
                                                <p className="text-sm">{entry.summary}</p>
                                            </div>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
