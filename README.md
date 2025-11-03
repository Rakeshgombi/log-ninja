# LogNinja VS Code Extension

LogNinja is a stealthy and efficient VS Code extension that automatically generates logging statements for selected variables in multiple programming languages. When you select a variable and press `Ctrl+Shift+L` (or `Cmd+Shift+L` on Mac), it silently strikes with a contextual log statement placed exactly where it should be.

## Features

- 🥷 **Stealthy Logging**: Generate log statements with ninja-like precision and speed
- 🎯 **Smart Detection**: Automatically detects file type and generates appropriate syntax
- 📍 **Contextual Information**: Includes file name, line number, file type, and variable name
- 🌐 **Multi-Language Support**: Supports 13+ programming languages
- ⚡ **Flexible Selection**: Works with selected text or word at cursor position
- 📝 **Smart Indentation**: Maintains proper code indentation and block placement

## Supported Languages

| Language   | Log Statement | File Extension |
|------------|---------------|----------------|
| TypeScript | `console.log` | .ts |
| JavaScript | `console.log` | .js |
| Python | `print` | .py |
| Java | `System.out.println` | .java |
| C# | `Console.WriteLine` | .cs |
| C++ | `std::cout` | .cpp |
| C | `printf` | .c |
| Go | `fmt.Printf` | .go |
| Rust | `println!` | .rs |
| PHP | `echo` | .php |
| Ruby | `puts` | .rb |
| Kotlin | `println` | .kt |
| Swift | `print` | .swift |

## Usage

### Method 1: Select and Log
1. Select a variable name in your code
2. Press `Ctrl+Shift+L` (Windows/Linux) or `Cmd+Shift+L` (Mac)
3. A log statement will be inserted on the next line

### Method 2: Cursor and Log
1. Place your cursor on a variable name
2. Press `Ctrl+Shift+L` (Windows/Linux) or `Cmd+Shift+L` (Mac)
3. The extension will detect the word at cursor and generate a log statement

### Example Output

**JavaScript/TypeScript:**
```javascript
const userName = "John Doe";
console.log('[JS] example.js:5 - userName:', userName);
```

**Python:**
```python
user_name = "John Doe"
print(f'[PY] example.py:5 - user_name: {user_name}')
```

**Java:**
```java
String userName = "John Doe";
System.out.println("[JAVA] Example.java:5 - userName: " + userName);
```

## Installation

### From VS Code Marketplace
1. Open VS Code
2. Go to Extensions (`Ctrl+Shift+X`)
3. Search for "LogNinja"
4. Click Install

### From Source
1. Clone this repository
2. Run `npm install`
3. Run `npm run compile`
4. Press `F5` to run the extension in a new Extension Development Host window

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Ctrl+Shift+L` (Windows/Linux) | Generate log statement |
| `Cmd+Shift+L` (Mac) | Generate log statement |

## Commands

You can also access the functionality through the Command Palette (`Ctrl+Shift+P`):
- `LogNinja: Generate Log Statement`

## Configuration

Currently, LogNinja works out of the box with default configurations for each supported language. Future versions will include customizable log formats and additional language support.

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

### Development Setup

1. Clone the repository
2. Run `npm install`
3. Open in VS Code
4. Press `F5` to run the extension in a new Extension Development Host window
5. Make your changes and test
6. Submit a Pull Request

## Changelog

### 0.0.1
- Initial release
- Support for 13+ programming languages
- Keyboard shortcut support (`Ctrl+Shift+L`)
- Contextual log statements with file information
- Smart variable detection

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Issues

If you encounter any issues or have feature requests, please file them in the [GitHub Issues](https://github.com/rakeshgombi/log-ninja/issues) section.

---

**Strike swiftly and debug efficiently with LogNinja! 🥷⚡**