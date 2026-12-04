import * as vscode from 'vscode';
import { Parser } from './parser';

export function activate(context: vscode.ExtensionContext)
{
	let activeEditor: vscode.TextEditor | undefined;
	let parser: Parser = new Parser();

	let updateDecorations = function (useHash = false)
	{
		if (activeEditor) decorate(activeEditor);
	};

	// Highlights one editor, using the language last passed to parser.SetRegex
	function decorate(editor: vscode.TextEditor)
	{
		if (!parser.supportedLanguage) return;

		parser.FindSingleLineComments(editor);
		parser.FindBlockComments(editor);
		parser.FindJSDocComments(editor);
		parser.ApplyDecorations(editor);
	}

	if (vscode.window.activeTextEditor)
	{
		activeEditor = vscode.window.activeTextEditor;

		parser.SetRegex(activeEditor.document.languageId);

		triggerUpdateDecorations();
	}

	vscode.window.onDidChangeActiveTextEditor( (editor) =>
	{
		activeEditor = editor;
		
		if (editor)
		{
			parser.SetRegex(editor.document.languageId);

			triggerUpdateDecorations();
		}
	}, null, context.subscriptions);

	vscode.workspace.onDidChangeTextDocument( event =>
	{
		if (activeEditor && event.document === activeEditor.document) {
			triggerUpdateDecorations();
		}
	}, null, context.subscriptions);

	// Apply tag changes as soon as settings are saved, without a window reload
	vscode.workspace.onDidChangeConfiguration( event =>
	{
		if (!event.affectsConfiguration('colorful-comments')) return;

		parser.ReloadSettings();
		repaintVisibleEditors();
	}, null, context.subscriptions);

	// Covers every visible editor, as the active one is often the settings file itself
	function repaintVisibleEditors()
	{
		for (const editor of vscode.window.visibleTextEditors)
		{
			parser.SetRegex(editor.document.languageId);
			decorate(editor);
		}

		// The parser is shared, so point it back at the active editor's language
		if (activeEditor) parser.SetRegex(activeEditor.document.languageId);
	}

	var timeout: NodeJS.Timer;

	function triggerUpdateDecorations()
	{
		if (timeout) {
			clearTimeout(timeout);
		}

		timeout = setTimeout(updateDecorations, 200);
	}
}

export function deactivate() { }