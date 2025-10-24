const { parentPort, workerData } = require('worker_threads');
const fs = require('fs').promises;
const path = require('path');

/**
 * Search worker for performing file searches in a separate thread
 */
async function performSearch() {
  const { searchPath, options } = workerData;
  
  try {
    const files = await getFilesToSearch(searchPath, options);
    let processedFiles = 0;
    const totalFiles = files.length;

    for (const file of files) {
      try {
        const result = await searchFile(file, options);
        
        if (result.totalMatches > 0) {
          parentPort.postMessage({
            type: 'result',
            data: result,
          });
        }

        processedFiles++;
        
        // Send progress update every 10 files
        if (processedFiles % 10 === 0) {
          parentPort.postMessage({
            type: 'progress',
            data: {
              processedFiles,
              totalFiles,
              currentFile: file,
            },
          });
        }

        // Check max results
        if (options.maxResults && processedFiles >= options.maxResults) {
          break;
        }
      } catch (error) {
        // Skip files that can't be read
        console.error(`Error searching file ${file}:`, error);
      }
    }

    parentPort.postMessage({
      type: 'complete',
      data: { processedFiles, totalFiles },
    });
  } catch (error) {
    parentPort.postMessage({
      type: 'error',
      data: error.message,
    });
  }
}

async function getFilesToSearch(searchPath, options) {
  const files = [];
  
  async function processDirectory(dirPath) {
    try {
      const entries = await fs.readdir(dirPath, { withFileTypes: true });

      for (const entry of entries) {
        const fullPath = path.join(dirPath, entry.name);

        // Check exclusions
        if (isExcluded(fullPath, options.exclude || [])) {
          continue;
        }

        if (entry.isDirectory()) {
          await processDirectory(fullPath);
        } else if (entry.isFile()) {
          // Check inclusions
          if (isIncluded(fullPath, options.include || [])) {
            files.push(fullPath);
          }
        }
      }
    } catch (error) {
      // Skip directories we can't read
    }
  }

  const stats = await fs.stat(searchPath);
  if (stats.isDirectory()) {
    await processDirectory(searchPath);
  } else {
    files.push(searchPath);
  }

  return files;
}

async function searchFile(filePath, options) {
  const content = await fs.readFile(filePath, 'utf-8');
  const lines = content.split('\n');
  const matches = [];

  const searchRegex = createSearchRegex(options);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    let match;

    while ((match = searchRegex.exec(line)) !== null) {
      const matchText = match[0];
      const column = match.index;

      matches.push({
        line: i + 1,
        column: column + 1,
        text: line,
        matchText,
        before: line.substring(0, column),
        after: line.substring(column + matchText.length),
      });

      // Prevent infinite loop for zero-width matches
      if (match.index === searchRegex.lastIndex) {
        searchRegex.lastIndex++;
      }
    }
  }

  return {
    filePath,
    matches,
    totalMatches: matches.length,
  };
}

function createSearchRegex(options) {
  let pattern = options.query;

  if (!options.regex) {
    // Escape special regex characters
    pattern = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  if (options.wholeWord) {
    pattern = `\\b${pattern}\\b`;
  }

  const flags = options.caseSensitive ? 'g' : 'gi';

  return new RegExp(pattern, flags);
}

function isExcluded(filePath, excludePatterns) {
  return excludePatterns.some((pattern) => {
    const regex = globToRegex(pattern);
    return regex.test(filePath);
  });
}

function isIncluded(filePath, includePatterns) {
  if (includePatterns.length === 0) {
    return true;
  }

  return includePatterns.some((pattern) => {
    const regex = globToRegex(pattern);
    return regex.test(filePath);
  });
}

function globToRegex(pattern) {
  let regexPattern = pattern
    .replace(/\./g, '\\.')
    .replace(/\*/g, '.*')
    .replace(/\?/g, '.');

  return new RegExp(regexPattern, 'i');
}

// Start the search
performSearch();
