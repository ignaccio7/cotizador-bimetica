import { parse, type MathNode } from 'mathjs';
import { AlertTriangle, ArrowDown, ArrowRight, CheckCircle2, GitBranch } from 'lucide-react';
import { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

interface FormulaFlowModalProps {
    name?: string;
    code?: string;
    expression: string;
    open: boolean;
    onOpenChange: (open: boolean) => void;
}

type AstBranch =
    | { kind: 'condition'; step: number; condText: string; yes: AstBranch; no: AstBranch }
    | { kind: 'leaf'; exprText: string };

interface SyntaxCheck {
    valid: boolean;
    ast: MathNode | null;
    error?: string;
    errorChar?: number;
    unclosed: Set<number>;
    extraClose: Set<number>;
    pairCount: number;
}

function checkSyntax(expression: string): SyntaxCheck {
    const stack: number[] = [];
    const extraClose = new Set<number>();
    let pairCount = 0;
    let quote: string | null = null;

    for (let i = 0; i < expression.length; i++) {
        const ch = expression[i];
        const prev = i > 0 ? expression[i - 1] : '';
        if (quote) {
            if (ch === quote && prev !== '\\') quote = null;
            continue;
        }
        if (ch === "'" || ch === '"') {
            quote = ch;
            continue;
        }
        if (ch === '(') stack.push(i);
        else if (ch === ')') {
            if (stack.length === 0) extraClose.add(i);
            else {
                stack.pop();
                pairCount++;
            }
        }
    }

    const unclosed = new Set(stack);
    if (!expression.trim()) {
        return { valid: false, ast: null, error: 'La expresión está vacía', unclosed, extraClose, pairCount };
    }
    try {
        return { valid: true, ast: parse(expression.trim()), unclosed, extraClose, pairCount };
    } catch (err: unknown) {
        const e = err as { message?: string; char?: number };
        return {
            valid: false,
            ast: null,
            error: e?.message || 'Error de sintaxis',
            errorChar: typeof e?.char === 'number' ? e.char : undefined,
            unclosed,
            extraClose,
            pairCount,
        };
    }
}

function unwrapParens(node: MathNode): MathNode {
    let curr = node;
    while (curr?.type === 'ParenthesisNode' && 'content' in curr) {
        curr = (curr as unknown as { content: MathNode }).content;
    }
    return curr;
}

function findFirstConditional(node: MathNode): MathNode | null {
    const u = unwrapParens(node);
    if (!u) return null;
    if (u.type === 'ConditionalNode') return u;
    let found: MathNode | null = null;
    u.forEach((child) => {
        if (!found) found = findFirstConditional(child);
    });
    return found;
}

export function FormulaFlowModal({
    name = 'Fórmula',
    code,
    expression,
    open,
    onOpenChange,
}: FormulaFlowModalProps) {
    const formulaTree = useMemo(() => {
        if (!open) return null;

        const syntax = checkSyntax(expression);
        if (!syntax.valid || !syntax.ast) {
            return { syntax, root: null, isWrapped: false, count: 0 };
        }

        const unwrapped = unwrapParens(syntax.ast);
        const firstCond = findFirstConditional(unwrapped);
        const isWrapped = Boolean(firstCond && unwrapped.type !== 'ConditionalNode');
        let step = 0;

        const buildBranch = (node: MathNode): AstBranch => {
            const u = unwrapParens(node);
            if (u.type === 'ConditionalNode') {
                const c = u as unknown as { condition: MathNode; trueExpr: MathNode; falseExpr: MathNode };
                step++;
                return {
                    kind: 'condition',
                    step,
                    condText: unwrapParens(c.condition).toString(),
                    yes: buildBranch(c.trueExpr),
                    no: buildBranch(c.falseExpr),
                };
            }
            return { kind: 'leaf', exprText: u.toString() };
        };

        const root = firstCond ? buildBranch(firstCond) : { kind: 'leaf' as const, exprText: unwrapped.toString() };
        return { syntax, root, isWrapped, count: step };
    }, [open, expression]);

    const renderAstBranch = (branch: AstBranch, role: 'root' | 'yes' | 'else' = 'root') => {
        if (branch.kind === 'leaf') {
            return (
                <div className="rounded-lg border border-border bg-card px-3 py-2 text-xs">
                    <div className="text-[10px] font-bold uppercase text-muted-foreground mb-0.5">
                        {role === 'else' ? 'Sino (Else)' : role === 'yes' ? 'Entonces (SÍ)' : 'Expresión'}
                    </div>
                    <code className="font-mono font-bold text-primary break-all">{branch.exprText}</code>
                </div>
            );
        }

        const yesIsNested = branch.yes.kind === 'condition';

        return (
            <div>
                <div className={`flex flex-col sm:flex-row gap-2 ${yesIsNested ? 'sm:items-start' : 'sm:items-center'}`}>
                    <div className="rounded-lg border border-primary/40 bg-card px-3 py-2 text-xs w-full sm:w-[270px] shrink-0">
                        <div className="mb-0.5">
                            <Badge variant="outline" className="text-[10px] font-mono px-1.5 py-0 border-primary/40 text-primary">
                                IF #{branch.step}
                            </Badge>
                        </div>
                        <code className="font-mono font-semibold text-foreground break-all">{branch.condText}</code>
                    </div>

                    <div className={`flex items-start gap-1.5 pl-4 sm:pl-0 ${yesIsNested ? 'sm:pt-2' : ''}`}>
                        <span
                            className={`inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 bg-emerald-600 text-white ${
                                !yesIsNested ? 'self-center' : 'mt-1.5'
                            }`}
                        >
                            SÍ <ArrowRight className="size-3" />
                        </span>
                        {yesIsNested ? (
                            <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/5 p-2.5">
                                {renderAstBranch(branch.yes, 'yes')}
                            </div>
                        ) : (
                            renderAstBranch(branch.yes, 'yes')
                        )}
                    </div>
                </div>

                <div className="flex flex-col items-start ml-8">
                    <div className="h-2.5 border-l-2 border-dashed border-border" />
                    <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded -ml-4 bg-amber-500 text-white">
                        NO <ArrowDown className="size-3" />
                    </span>
                    <div className="h-2.5 border-l-2 border-dashed border-border" />
                </div>

                {renderAstBranch(branch.no, 'else')}
            </div>
        );
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col gap-3 p-4 sm:p-5">
                <DialogHeader className="shrink-0">
                    <div className="flex items-center gap-2.5 pr-6">
                        <div className="p-2 rounded-lg bg-[#2684a8]/15 text-[#2684a8] border border-[#2684a8]/30">
                            <GitBranch className="size-4" />
                        </div>
                        <div>
                            <DialogTitle className="text-sm font-bold text-foreground flex items-center gap-2">
                                Caminos de la Fórmula: {name || 'Fórmula'}
                                {code && (
                                    <Badge variant="outline" className="font-mono text-[10px] text-[#2684a8] border-[#2684a8]/40">
                                        {code}
                                    </Badge>
                                )}
                            </DialogTitle>
                            <DialogDescription className="text-xs text-muted-foreground">
                                Desglose de cada condición (if / ? :) y revisión de paréntesis.
                            </DialogDescription>
                        </div>
                    </div>
                </DialogHeader>

                {formulaTree && (
                    <div className="flex-1 overflow-auto pr-1 space-y-3">
                        {formulaTree.syntax.valid && formulaTree.syntax.unclosed.size === 0 && formulaTree.syntax.extraClose.size === 0 ? (
                            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs">
                                <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 dark:text-emerald-300">
                                    <CheckCircle2 className="size-4" />
                                    Paréntesis balanceados ({formulaTree.syntax.pairCount} pares) · {formulaTree.count} condiciones (? :)
                                </span>
                            </div>
                        ) : (
                            <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 space-y-2 text-xs">
                                <div className="flex items-center gap-1.5 font-bold text-destructive">
                                    <AlertTriangle className="size-4" />
                                    <span>
                                        {formulaTree.syntax.unclosed.size > 0 && `Falta cerrar ${formulaTree.syntax.unclosed.size} "(". `}
                                        {formulaTree.syntax.extraClose.size > 0 && `Sobra ${formulaTree.syntax.extraClose.size} ")". `}
                                        {formulaTree.syntax.error}
                                    </span>
                                </div>
                                <div className="rounded bg-background border border-destructive/30 p-2 font-mono text-xs break-all leading-relaxed">
                                    {expression.split('').map((ch, idx) => {
                                        const bad = formulaTree.syntax.unclosed.has(idx) || formulaTree.syntax.extraClose.has(idx);
                                        const errAt = formulaTree.syntax.errorChar !== undefined && idx === formulaTree.syntax.errorChar - 1;
                                        return bad ? (
                                            <span key={idx} className="bg-destructive text-white font-black px-1 mx-0.5 rounded">
                                                {ch}
                                            </span>
                                        ) : errAt ? (
                                            <span key={idx} className="bg-amber-300/60 underline decoration-destructive decoration-2 font-black">
                                                {ch}
                                            </span>
                                        ) : (
                                            <span key={idx}>{ch}</span>
                                        );
                                    })}
                                </div>
                            </div>
                        )}

                        {formulaTree.isWrapped && (
                            <div className="rounded-md border border-[#2684a8]/30 bg-[#2684a8]/10 px-3 py-1.5 text-[11px]">
                                <strong>Operación externa:</strong> estas condiciones están dentro de otra operación (ej. <code className="font-mono">ceil(...) + viatico</code>).
                            </div>
                        )}

                        {formulaTree.root && (
                            <div className="rounded-xl border border-border bg-muted/15 p-3 overflow-x-auto">
                                {renderAstBranch(formulaTree.root)}
                            </div>
                        )}
                    </div>
                )}
            </DialogContent>
        </Dialog>
    );
}
