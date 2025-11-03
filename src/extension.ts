// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import * as path from 'path';

// Interface for language-specific log configurations
interface LanguageConfig {
	logStatement: string;
	commentPrefix: string;
	extension: string;
}

// Language configurations for different programming languages
const languageConfigurations: { [key: string]: LanguageConfig } = {
	'typescript': {
		logStatement: 'console.log',
		commentPrefix: '//',
		extension: 'ts'
	},
	'javascript': {
		logStatement: 'console.log',
		commentPrefix: '//',
		extension: 'js'
	},
	'python': {
		logStatement: 'print',
		commentPrefix: '#',
		extension: 'py'
	},
	'java': {
		logStatement: 'System.out.println',
		commentPrefix: '//',
		extension: 'java'
	},
	'csharp': {
		logStatement: 'Console.WriteLine',
		commentPrefix: '//',
		extension: 'cs'
	},
	'cpp': {
		logStatement: 'std::cout',
		commentPrefix: '//',
		extension: 'cpp'
	},
	'c': {
		logStatement: 'printf',
		commentPrefix: '//',
		extension: 'c'
	},
	'go': {
		logStatement: 'fmt.Println',
		commentPrefix: '//',
		extension: 'go'
	},
	'rust': {
		logStatement: 'println!',
		commentPrefix: '//',
		extension: 'rs'
	},
	'php': {
		logStatement: 'echo',
		commentPrefix: '//',
		extension: 'php'
	},
	'ruby': {
		logStatement: 'puts',
		commentPrefix: '#',
		extension: 'rb'
	},
	'kotlin': {
		logStatement: 'println',
		commentPrefix: '//',
		extension: 'kt'
	},
	'swift': {
		logStatement: 'print',
		commentPrefix: '//',
		extension: 'swift'
	}
};

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Congratulations, your extension "log-ninja" is now active!');

	// The command has been defined in the package.json file
	// Now provide the implementation of the command with registerCommand
	// The commandId parameter must match the command field in package.json
	const disposable = vscode.commands.registerCommand('log-ninja.generateLog', () => {
		generateLogStatement();
	});

	context.subscriptions.push(disposable);
}

/**
 * Generates a log statement for the selected variable or word at cursor
 */
function generateLogStatement() {
	const editor = vscode.window.activeTextEditor;
	
	if (!editor) {
		vscode.window.showErrorMessage('No active editor found!');
		return;
	}

	const document = editor.document;
	const selection = editor.selection;
	
	// Get the variable name from selection or word at cursor
	let variableName: string;
	let targetPosition: vscode.Position;
	
	if (!selection.isEmpty) {
		// Use selected text as variable name
		variableName = document.getText(selection).trim();
		targetPosition = selection.end;
	} else {
		// Get word at cursor position
		const cursorPosition = selection.active;
		const wordRange = document.getWordRangeAtPosition(cursorPosition);
		
		if (!wordRange) {
			vscode.window.showErrorMessage('No variable selected or found at cursor position!');
			return;
		}
		
		variableName = document.getText(wordRange);
		targetPosition = wordRange.end;
	}
	
	if (!variableName || variableName.trim() === '') {
		vscode.window.showErrorMessage('No valid variable name found!');
		return;
	}
	
	// Get language configuration
	const languageId = document.languageId;
	const config = getLanguageConfig(languageId);
	
	// Get file information
	const fileName = path.basename(document.fileName);
	const lineNumber = targetPosition.line + 1; // VS Code lines are 0-indexed
	const fileType = config.extension;
	
	// Generate log statement
	const logStatement = generateLogStatementText(config, variableName, fileName, lineNumber, fileType);
	
	// Determine the best insertion point and indentation
	const insertionInfo = getOptimalInsertionPoint(document, targetPosition, selection, languageId);
	
	editor.edit(editBuilder => {
		// Insert the log statement at the optimal position
		editBuilder.insert(insertionInfo.position, `${insertionInfo.prefix}${insertionInfo.indentation}${logStatement}${insertionInfo.suffix}`);
	}).then(() => {
		// Move cursor to the end of the inserted log statement
		const newLineNumber = insertionInfo.position.line + (insertionInfo.prefix ? 1 : 0);
		const newPosition = new vscode.Position(newLineNumber, insertionInfo.indentation.length + logStatement.length);
		editor.selection = new vscode.Selection(newPosition, newPosition);
		
		// Show success message
		// vscode.window.showInformationMessage(`Log statement generated for variable: ${variableName}`);
	});
}

/**
 * Determines the optimal insertion point for a log statement
 */
function getOptimalInsertionPoint(
	document: vscode.TextDocument, 
	targetPosition: vscode.Position, 
	selection: vscode.Selection, 
	languageId: string
): { position: vscode.Position; indentation: string; prefix: string; suffix: string } {
	
	// Check if the variable is a function/method parameter
	const parameterInfo = checkIfParameter(document, targetPosition, languageId);
	
	if (parameterInfo) {
		// Variable is a parameter, insert at the beginning of the function body
		return {
			position: parameterInfo.functionBodyStart,
			indentation: parameterInfo.bodyIndentation,
			prefix: '\n',
			suffix: ''
		};
	}
	
	// For regular variables, insert on the next line with appropriate indentation
	const currentLine = document.lineAt(targetPosition.line);
	const lineEnd = currentLine.range.end;
	
	// Get indentation based on the variable's position
	let indentation: string;
	if (!selection.isEmpty) {
		indentation = getIndentationAtPosition(document, selection.start);
	} else {
		const cursorPosition = selection.active;
		const wordRange = document.getWordRangeAtPosition(cursorPosition);
		if (wordRange) {
			indentation = getIndentationAtPosition(document, wordRange.start);
		} else {
			indentation = getIndentation(document, targetPosition.line);
		}
	}
	
	return {
		position: lineEnd,
		indentation: indentation,
		prefix: '\n',
		suffix: ''
	};
}

/**
 * Checks if a variable at the given position is a function/method parameter
 */
function checkIfParameter(
	document: vscode.TextDocument, 
	position: vscode.Position, 
	languageId: string
): { functionBodyStart: vscode.Position; bodyIndentation: string } | null {
	
	const line = document.lineAt(position.line);
	const lineText = line.text;
	
	// Check if current line contains a function definition
	const functionPattern = getFunctionPattern(languageId);
	if (!functionPattern.test(lineText.trim())) {
		return null;
	}
	
	// Find where the function body starts
	const functionBodyInfo = findFunctionBodyStart(document, position.line, languageId);
	if (!functionBodyInfo) {
		return null;
	}
	
	return functionBodyInfo;
}

/**
 * Gets the regex pattern for detecting function definitions
 */
function getFunctionPattern(languageId: string): RegExp {
	switch (languageId) {
		case 'python':
			return /^def\s+\w+\s*\([^)]*\)\s*:/;
		case 'javascript':
		case 'typescript':
			return /^(function\s+\w+\s*\([^)]*\)|const\s+\w+\s*=\s*\([^)]*\)\s*=>|\w+\s*\([^)]*\)\s*\{?)/;
		case 'java':
		case 'csharp':
		case 'kotlin':
			return /^(public\s+|private\s+|protected\s+|static\s+)*\w+\s+\w+\s*\([^)]*\)/;
		case 'cpp':
		case 'c':
			return /^\w+\s+\w+\s*\([^)]*\)/;
		case 'go':
			return /^func\s+\w+\s*\([^)]*\)/;
		case 'rust':
			return /^fn\s+\w+\s*\([^)]*\)/;
		case 'php':
			return /^(public\s+|private\s+|protected\s+)*function\s+\w+\s*\([^)]*\)/;
		case 'ruby':
			return /^def\s+\w+(\s*\([^)]*\))?/;
		case 'swift':
			return /^func\s+\w+\s*\([^)]*\)/;
		default:
			return /^(function\s+\w+\s*\([^)]*\)|\w+\s*\([^)]*\)\s*\{?)/;
	}
}

/**
 * Finds where the function body starts after a function definition
 */
function findFunctionBodyStart(
	document: vscode.TextDocument, 
	functionLine: number, 
	languageId: string
): { functionBodyStart: vscode.Position; bodyIndentation: string } | null {
	
	const functionLineText = document.lineAt(functionLine).text;
	const functionIndent = getIndentation(document, functionLine);
	const standardIndent = getStandardIndentation(languageId);
	const expectedBodyIndent = functionIndent + standardIndent;
	
	if (languageId === 'python') {
		// Python: function body starts on the next line after the colon
		return {
			functionBodyStart: new vscode.Position(functionLine, functionLineText.length),
			bodyIndentation: expectedBodyIndent
		};
	} else {
		// C-style languages: check if opening brace is on same line or next line
		if (functionLineText.includes('{')) {
			// Opening brace on same line, body starts on next line
			return {
				functionBodyStart: new vscode.Position(functionLine, functionLineText.length),
				bodyIndentation: expectedBodyIndent
			};
		} else {
			// Look for opening brace on next lines
			for (let i = functionLine + 1; i < Math.min(functionLine + 3, document.lineCount); i++) {
				const nextLine = document.lineAt(i);
				if (nextLine.text.trim().startsWith('{')) {
					return {
						functionBodyStart: new vscode.Position(i, nextLine.text.length),
						bodyIndentation: expectedBodyIndent
					};
				}
			}
			// If no brace found, assume body starts on next line
			return {
				functionBodyStart: new vscode.Position(functionLine, functionLineText.length),
				bodyIndentation: expectedBodyIndent
			};
		}
	}
}

/**
 * Gets the language configuration for the given language ID
 */
function getLanguageConfig(languageId: string): LanguageConfig {
	return languageConfigurations[languageId] || {
		logStatement: 'console.log',
		commentPrefix: '//',
		extension: 'txt'
	};
}

/**
 * Generates the actual log statement text
 */
function generateLogStatementText(config: LanguageConfig, variableName: string, fileName: string, lineNumber: number, fileType: string): string {
	const contextInfo = `[${fileType.toUpperCase()}] ${fileName}:${lineNumber}`;
	
	switch (config.logStatement) {
		case 'console.log':
			return `console.log('${contextInfo} - ${variableName}:', ${variableName});`;
		case 'print':
			return `print(f'${contextInfo} - ${variableName}: {${variableName}}')`;
		case 'System.out.println':
			return `System.out.println("${contextInfo} - ${variableName}: " + ${variableName});`;
		case 'Console.WriteLine':
			return `Console.WriteLine($"${contextInfo} - ${variableName}: {${variableName}}");`;
		case 'std::cout':
			return `std::cout << "${contextInfo} - ${variableName}: " << ${variableName} << std::endl;`;
		case 'printf':
			return `printf("${contextInfo} - ${variableName}: %s\\n", ${variableName});`;
		case 'fmt.Println':
			return `fmt.Printf("${contextInfo} - ${variableName}: %v\\n", ${variableName})`;
		case 'println!':
			return `println!("${contextInfo} - ${variableName}: {:?}", ${variableName});`;
		case 'echo':
			return `echo "${contextInfo} - ${variableName}: " . $${variableName};`;
		case 'puts':
			return `puts "${contextInfo} - ${variableName}: #{${variableName}}"`;
		case 'println':
			return `println("${contextInfo} - ${variableName}: $${variableName}")`;
		case 'print':
			if (config.extension === 'swift') {
				return `print("${contextInfo} - ${variableName}: \\(${variableName})")`;
			}
			return `print('${contextInfo} - ${variableName}:', ${variableName})`;
		default:
			return `console.log('${contextInfo} - ${variableName}:', ${variableName});`;
	}
}

/**
 * Gets the indentation of the current line
 */
function getIndentation(document: vscode.TextDocument, lineNumber: number): string {
	const line = document.lineAt(lineNumber);
	const text = line.text;
	const match = text.match(/^(\s*)/);
	return match ? match[1] : '';
}

/**
 * Gets the indentation that should be used based on the variable's position
 * This considers code blocks and places log statements inside appropriate blocks
 */
function getIndentationAtPosition(document: vscode.TextDocument, position: vscode.Position): string {
	const line = document.lineAt(position.line);
	const lineText = line.text;
	
	// Get the base indentation of the current line
	const baseIndentation = getIndentation(document, position.line);
	
	// Check if we're inside a code block that needs special handling
	const blockInfo = findContainingBlock(document, position);
	
	if (blockInfo) {
		// We're inside a block, use the block's inner indentation
		return blockInfo.innerIndentation;
	}
	
	// Extract the text from the start of the line to the variable position
	const textBeforeVariable = lineText.substring(0, position.character);
	
	// If the variable is at the beginning of meaningful code (after whitespace),
	// use the base indentation
	if (textBeforeVariable.trim() === '') {
		return baseIndentation;
	}
	
	// If the variable is inside a statement, use the line's indentation
	return baseIndentation;
}

/**
 * Finds the containing code block for a given position
 * Returns information about the block and appropriate indentation
 */
function findContainingBlock(document: vscode.TextDocument, position: vscode.Position): { innerIndentation: string } | null {
	const languageId = document.languageId;
	
	// Look backwards from the current position to find block starts
	for (let lineNum = position.line; lineNum >= 0; lineNum--) {
		const line = document.lineAt(lineNum);
		const lineText = line.text.trim();
		
		if (lineText === '') {
			continue;
		}
		
		// Check for different types of blocks based on language
		const blockPattern = getBlockPattern(languageId);
		if (blockPattern.test(lineText)) {
			// Found a block start, now find the opening brace or colon
			const blockIndent = getIndentation(document, lineNum);
			const innerIndent = getInnerBlockIndentation(document, lineNum, languageId);
			
			if (innerIndent) {
				return { innerIndentation: innerIndent };
			}
		}
	}
	
	return null;
}

/**
 * Gets the regex pattern for detecting code blocks based on language
 */
function getBlockPattern(languageId: string): RegExp {
	switch (languageId) {
		case 'python':
			// Python: function, class, if, for, while, try, etc. followed by :
			return /^(def\s+\w+|class\s+\w+|if\s+.+|for\s+.+|while\s+.+|try|except|finally|with\s+.+):/;
		
		case 'javascript':
		case 'typescript':
		case 'java':
		case 'csharp':
		case 'cpp':
		case 'c':
		case 'go':
		case 'rust':
		case 'kotlin':
		case 'swift':
			// C-style languages: function, class, if, for, while, etc. followed by { or ending with )
			return /^(function\s+\w+|class\s+\w+|if\s*\(|for\s*\(|while\s*\(|switch\s*\(|\w+\s*\(.*\)\s*\{?|public\s+|private\s+|protected\s+|static\s+)/;
		
		case 'php':
			return /^(function\s+\w+|class\s+\w+|if\s*\(|for\s*\(|while\s*\(|\w+\s*\(.*\)\s*\{?)/;
		
		case 'ruby':
			// Ruby: def, class, if, for, while, etc.
			return /^(def\s+\w+|class\s+\w+|if\s+.+|for\s+.+|while\s+.+|begin)/;
		
		default:
			// Default to C-style syntax
			return /^(function\s+\w+|class\s+\w+|if\s*\(|for\s*\(|while\s*\(|\w+\s*\(.*\)\s*\{?)/;
	}
}

/**
 * Gets the inner indentation for a code block
 */
function getInnerBlockIndentation(document: vscode.TextDocument, blockStartLine: number, languageId: string): string | null {
	const blockLine = document.lineAt(blockStartLine);
	const blockIndent = getIndentation(document, blockStartLine);
	
	// Look for the next non-empty line after the block start to determine inner indentation
	for (let lineNum = blockStartLine + 1; lineNum < document.lineCount; lineNum++) {
		const line = document.lineAt(lineNum);
		const lineText = line.text;
		
		if (lineText.trim() === '') {
			continue;
		}
		
		// Check if this line is inside the block
		const lineIndent = getIndentation(document, lineNum);
		
		if (lineIndent.length > blockIndent.length) {
			// This line is indented more than the block start, so it's inside the block
			return lineIndent;
		} else if (lineIndent.length <= blockIndent.length) {
			// This line is at the same level or less, might be end of block
			// For languages without explicit block content, create standard indentation
			break;
		}
	}
	
	// If we didn't find existing inner content, create standard indentation
	const standardIndent = getStandardIndentation(languageId);
	return blockIndent + standardIndent;
}

/**
 * Gets the standard indentation increment for different languages
 */
function getStandardIndentation(languageId: string): string {
	switch (languageId) {
		case 'python':
			return '    '; // 4 spaces for Python
		case 'javascript':
		case 'typescript':
			return '    '; // 4 spaces for JS/TS
		case 'java':
		case 'csharp':
		case 'kotlin':
			return '    '; // 4 spaces for Java/C#/Kotlin
		case 'cpp':
		case 'c':
			return '    '; // 4 spaces for C/C++
		case 'go':
			return '\t'; // Tab for Go
		case 'rust':
			return '    '; // 4 spaces for Rust
		case 'php':
			return '    '; // 4 spaces for PHP
		case 'ruby':
			return '  '; // 2 spaces for Ruby
		case 'swift':
			return '    '; // 4 spaces for Swift
		default:
			return '    '; // Default to 4 spaces
	}
}

// This method is called when your extension is deactivated
export function deactivate() {}
