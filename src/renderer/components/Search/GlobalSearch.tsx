import React, { useState, useEffect, useCallback } from 'react';
import './GlobalSearch.css';

interface SearchResult {
  file: string;
  line: number;
  column: number;
  text: string;
  match: string;
}

export const GlobalSearch: React.FC = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchIn, setSearchIn] = useState<'files' | 'content'>('content');
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [useRegex, setUseRegex] = useState(false);
  const [includePattern, setIncludePattern] = useState('');
  const [excludePattern, setExcludePattern] = useState('node_modules,dist,build');

  const performSearch = useCallback(async () => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setIsSearching(true);

    try {
      // Simulate search - replace with actual search implementation
      await new Promise(resolve => setTimeout(resolve, 500));

      const mockResults: SearchResult[] = [
        {
          file: 'src/main/main.ts',
          line: 45,
          column: 12,
          text: '  const mainWindow = new BrowserWindow({',
          match: query,
        },
        {
          file: 'src/renderer/App.tsx',
          line: 23,
          column: 8,
          text: '    <div className="app">',
          match: query,
        },
      ];

      setResults(mockResults);
    } catch (error) {
      console.error('Search failed:', error);
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, [query, searchIn, caseSensitive, useRegex, includePattern, excludePattern]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      if (query) {
        performSearch();
      }
    }, 300);

    return () => clearTimeout(debounce);
  }, [query, performSearch]);

  const handleResultClick = (result: SearchResult) => {
    // Open file at specific line
    console.log('Open file:', result.file, 'at line:', result.line);
  };

  return (
    <div className="global-search">
      {/* Search Header */}
      <div className="search-header">
        <h3>🔍 Search</h3>
      </div>

      {/* Search Input */}
      <div className="search-input-container">
        <input
          type="text"
          className="search-input"
          placeholder="Search in workspace..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        {isSearching && <div className="search-spinner">⏳</div>}
      </div>

      {/* Search Options */}
      <div className="search-options">
        <div className="search-mode">
          <button
            className={searchIn === 'content' ? 'active' : ''}
            onClick={() => setSearchIn('content')}
          >
            Content
          </button>
          <button
            className={searchIn === 'files' ? 'active' : ''}
            onClick={() => setSearchIn('files')}
          >
            Files
          </button>
        </div>

        <div className="search-flags">
          <button
            className={`flag-btn ${caseSensitive ? 'active' : ''}`}
            onClick={() => setCaseSensitive(!caseSensitive)}
            title="Match Case"
          >
            Aa
          </button>
          <button
            className={`flag-btn ${useRegex ? 'active' : ''}`}
            onClick={() => setUseRegex(!useRegex)}
            title="Use Regular Expression"
          >
            .*
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="search-filters">
        <div className="filter-group">
          <label>Include:</label>
          <input
            type="text"
            placeholder="*.ts, *.tsx"
            value={includePattern}
            onChange={(e) => setIncludePattern(e.target.value)}
          />
        </div>
        <div className="filter-group">
          <label>Exclude:</label>
          <input
            type="text"
            placeholder="node_modules, dist"
            value={excludePattern}
            onChange={(e) => setExcludePattern(e.target.value)}
          />
        </div>
      </div>

      {/* Results */}
      <div className="search-results">
        {results.length > 0 && (
          <div className="results-header">
            <span>{results.length} results</span>
          </div>
        )}

        <div className="results-list">
          {results.map((result, index) => (
            <div
              key={index}
              className="result-item"
              onClick={() => handleResultClick(result)}
            >
              <div className="result-file">
                📄 {result.file}
              </div>
              <div className="result-location">
                Line {result.line}, Col {result.column}
              </div>
              <div className="result-text">
                {result.text}
              </div>
            </div>
          ))}
        </div>

        {query && results.length === 0 && !isSearching && (
          <div className="no-results">
            <p>No results found</p>
          </div>
        )}

        {!query && (
          <div className="search-placeholder">
            <p>🔍 Enter search query</p>
            <p className="placeholder-hint">
              Search across all files in your workspace
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
