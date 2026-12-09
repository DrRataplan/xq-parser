import { NonTerminal, Terminal } from './Node.ts';
import findCommentsInWhitespace from './findCommentsInWhitespace.ts';

export type NameResolvers = {
	getTerminalName(id: number): string;
	getNonterminalName(id: number): string;
};

export default class Handler {
	public root: NonTerminal | null = null;
	public code: string = '';
	public comments: Terminal[] = [];

	private stack: (Terminal | NonTerminal)[] = [];

	private names: NameResolvers | null;

	/**
	 * Newer REx versions emit numeric ids for (non)terminals, older ones emit names. Both are supported:
	 * numeric ids are resolved through the given parser class.
	 */
	constructor(names: NameResolvers | null = null) {
		this.names = names;
		this.reset('');
	}

	reset(code: string) {
		this.root = new NonTerminal('ROOT', 0, code.length);
		this.stack = [this.root];
		this.code = code;
		this.comments = [];
	}
	startNonterminal(id: number | string, start: number) {
		const node = new NonTerminal(this.nonterminalName(id), start);
		const parent = this.peek();
		parent.children.push(node);
		this.stack.push(node);
	}
	endNonterminal(_id: number | string, end: number) {
		const nonTerminal = this.stack.pop()!;
		nonTerminal.end = end;
	}
	terminal(id: number | string, start: number, end: number) {
		const node = new Terminal(this.terminalName(id), this.code.substring(start, end), start, end);
		const parent = this.peek();
		parent.children.push(node);
	}

	private nonterminalName(id: number | string): string {
		return typeof id === 'string' ? id : this.names!.getNonterminalName(id);
	}
	private terminalName(id: number | string): string {
		return typeof id === 'string' ? id : this.names!.getTerminalName(id);
	}

	whitespace(begin: number, end: number) {
		const contents = this.code.substring(begin, end);
		const comments = findCommentsInWhitespace(contents, begin);
		for (const comment of comments) {
			this.comments.push(comment);
		}
	}

	peek(): NonTerminal {
		return this.stack[this.stack.length - 1] as NonTerminal;
	}
}
