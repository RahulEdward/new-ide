import React, { useState, useEffect } from 'react';
import './PluginMarketplace.css';

export interface MarketplacePlugin {
  id: string;
  name: string;
  description: string;
  version: string;
  author: string;
  category: 'language' | 'tool' | 'ai' | 'theme' | 'workflow' | 'agent';
  downloads: number;
  rating: number;
  icon?: string;
  screenshots?: string[];
  installed?: boolean;
  enabled?: boolean;
}

export const PluginMarketplace: React.FC = () => {
  const [plugins, setPlugins] = useState<MarketplacePlugin[]>([]);
  const [selectedPlugin, setSelectedPlugin] = useState<MarketplacePlugin | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'marketplace' | 'installed'>('marketplace');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadPlugins();
  }, [activeTab]);

  const loadPlugins = async () => {
    setLoading(true);
    try {
      // Mock data - replace with actual API call
      const mockPlugins: MarketplacePlugin[] = [
        {
          id: 'python-support',
          name: 'Python Language Support',
          description: 'Complete Python language support with IntelliSense, debugging, and linting',
          version: '1.2.0',
          author: 'Python Team',
          category: 'language',
          downloads: 15420,
          rating: 4.8,
          icon: '🐍',
          installed: false,
        },
        {
          id: 'git-integration',
          name: 'Advanced Git Integration',
          description: 'Enhanced Git features with visual diff, merge tools, and branch management',
          version: '2.1.5',
          author: 'Git Tools',
          category: 'tool',
          downloads: 23150,
          rating: 4.9,
          icon: '📦',
          installed: true,
          enabled: true,
        },
        {
          id: 'ai-copilot',
          name: 'AI Code Copilot',
          description: 'AI-powered code completion and generation using Claude',
          version: '1.0.3',
          author: 'AI Team',
          category: 'ai',
          downloads: 8920,
          rating: 4.7,
          icon: '🤖',
          installed: false,
        },
        {
          id: 'dark-pro-theme',
          name: 'Dark Pro Theme',
          description: 'Beautiful dark theme with vibrant syntax highlighting',
          version: '3.0.1',
          author: 'Theme Studio',
          category: 'theme',
          downloads: 45230,
          rating: 4.9,
          icon: '🎨',
          installed: true,
          enabled: false,
        },
        {
          id: 'workflow-automation',
          name: 'Workflow Automation',
          description: 'Automate repetitive tasks with custom workflows',
          version: '1.5.0',
          author: 'Automation Inc',
          category: 'workflow',
          downloads: 5670,
          rating: 4.6,
          icon: '⚡',
          installed: false,
        },
        {
          id: 'custom-agent',
          name: 'Custom AI Agent Builder',
          description: 'Create and deploy custom AI agents for specific tasks',
          version: '1.1.2',
          author: 'Agent Labs',
          category: 'agent',
          downloads: 3420,
          rating: 4.5,
          icon: '🎯',
          installed: false,
        },
      ];

      if (activeTab === 'installed') {
        setPlugins(mockPlugins.filter(p => p.installed));
      } else {
        setPlugins(mockPlugins);
      }
    } catch (error) {
      console.error('Failed to load plugins:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInstall = async (plugin: MarketplacePlugin) => {
    try {
      console.log('Installing plugin:', plugin.id);
      // Call backend API to install plugin
      plugin.installed = true;
      setPlugins([...plugins]);
    } catch (error) {
      console.error('Failed to install plugin:', error);
    }
  };

  const handleUninstall = async (plugin: MarketplacePlugin) => {
    try {
      console.log('Uninstalling plugin:', plugin.id);
      plugin.installed = false;
      setPlugins([...plugins]);
    } catch (error) {
      console.error('Failed to uninstall plugin:', error);
    }
  };

  const handleEnable = async (plugin: MarketplacePlugin) => {
    try {
      console.log('Enabling plugin:', plugin.id);
      plugin.enabled = true;
      setPlugins([...plugins]);
    } catch (error) {
      console.error('Failed to enable plugin:', error);
    }
  };

  const handleDisable = async (plugin: MarketplacePlugin) => {
    try {
      console.log('Disabling plugin:', plugin.id);
      plugin.enabled = false;
      setPlugins([...plugins]);
    } catch (error) {
      console.error('Failed to disable plugin:', error);
    }
  };

  const filteredPlugins = plugins.filter(plugin => {
    const matchesSearch = plugin.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         plugin.description.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = filterCategory === 'all' || plugin.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const getCategoryIcon = (category: string) => {
    const icons: Record<string, string> = {
      language: '💻',
      tool: '🔧',
      ai: '🤖',
      theme: '🎨',
      workflow: '⚡',
      agent: '🎯',
    };
    return icons[category] || '📦';
  };

  return (
    <div className="plugin-marketplace">
      {/* Header */}
      <div className="marketplace-header">
        <h2>🔌 Plugin Marketplace</h2>
        <div className="header-tabs">
          <button
            className={`tab ${activeTab === 'marketplace' ? 'active' : ''}`}
            onClick={() => setActiveTab('marketplace')}
          >
            🛒 Marketplace
          </button>
          <button
            className={`tab ${activeTab === 'installed' ? 'active' : ''}`}
            onClick={() => setActiveTab('installed')}
          >
            📦 Installed ({plugins.filter(p => p.installed).length})
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="marketplace-toolbar">
        <input
          type="text"
          className="search-input"
          placeholder="🔍 Search plugins..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <select
          className="category-filter"
          value={filterCategory}
          onChange={(e) => setFilterCategory(e.target.value)}
        >
          <option value="all">All Categories</option>
          <option value="language">💻 Language Support</option>
          <option value="tool">🔧 Tool Integration</option>
          <option value="ai">🤖 AI Enhancement</option>
          <option value="theme">🎨 Theme & UI</option>
          <option value="workflow">⚡ Workflow Automation</option>
          <option value="agent">🎯 Custom Agents</option>
        </select>
      </div>

      {/* Content */}
      <div className="marketplace-content">
        {/* Plugin List */}
        <div className="plugin-list">
          {loading ? (
            <div className="loading-state">
              <div className="spinner">⏳</div>
              <p>Loading plugins...</p>
            </div>
          ) : filteredPlugins.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📭</div>
              <p>No plugins found</p>
            </div>
          ) : (
            filteredPlugins.map(plugin => (
              <div
                key={plugin.id}
                className={`plugin-card ${selectedPlugin?.id === plugin.id ? 'selected' : ''}`}
                onClick={() => setSelectedPlugin(plugin)}
              >
                <div className="plugin-icon">{plugin.icon || getCategoryIcon(plugin.category)}</div>
                <div className="plugin-info">
                  <div className="plugin-header">
                    <h3>{plugin.name}</h3>
                    {plugin.installed && (
                      <span className="installed-badge">✓ Installed</span>
                    )}
                  </div>
                  <p className="plugin-description">{plugin.description}</p>
                  <div className="plugin-meta">
                    <span className="plugin-author">👤 {plugin.author}</span>
                    <span className="plugin-version">v{plugin.version}</span>
                    <span className="plugin-downloads">⬇️ {plugin.downloads.toLocaleString()}</span>
                    <span className="plugin-rating">⭐ {plugin.rating}</span>
                  </div>
                  <div className="plugin-actions">
                    {!plugin.installed ? (
                      <button
                        className="btn-install"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleInstall(plugin);
                        }}
                      >
                        📥 Install
                      </button>
                    ) : (
                      <>
                        {plugin.enabled ? (
                          <button
                            className="btn-disable"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDisable(plugin);
                            }}
                          >
                            ⏸️ Disable
                          </button>
                        ) : (
                          <button
                            className="btn-enable"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEnable(plugin);
                            }}
                          >
                            ▶️ Enable
                          </button>
                        )}
                        <button
                          className="btn-uninstall"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleUninstall(plugin);
                          }}
                        >
                          🗑️ Uninstall
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Plugin Details */}
        {selectedPlugin && (
          <div className="plugin-details">
            <div className="details-header">
              <div className="details-icon">{selectedPlugin.icon || getCategoryIcon(selectedPlugin.category)}</div>
              <div>
                <h2>{selectedPlugin.name}</h2>
                <p className="details-author">by {selectedPlugin.author}</p>
              </div>
            </div>

            <div className="details-stats">
              <div className="stat">
                <div className="stat-value">{selectedPlugin.downloads.toLocaleString()}</div>
                <div className="stat-label">Downloads</div>
              </div>
              <div className="stat">
                <div className="stat-value">⭐ {selectedPlugin.rating}</div>
                <div className="stat-label">Rating</div>
              </div>
              <div className="stat">
                <div className="stat-value">v{selectedPlugin.version}</div>
                <div className="stat-label">Version</div>
              </div>
            </div>

            <div className="details-section">
              <h3>Description</h3>
              <p>{selectedPlugin.description}</p>
            </div>

            <div className="details-section">
              <h3>Category</h3>
              <span className="category-badge">
                {getCategoryIcon(selectedPlugin.category)} {selectedPlugin.category}
              </span>
            </div>

            <div className="details-section">
              <h3>Features</h3>
              <ul>
                <li>✅ Full TypeScript support</li>
                <li>✅ Hot reload in development</li>
                <li>✅ Secure sandbox execution</li>
                <li>✅ Automatic updates</li>
              </ul>
            </div>

            <div className="details-actions">
              {!selectedPlugin.installed ? (
                <button
                  className="btn-primary btn-large"
                  onClick={() => handleInstall(selectedPlugin)}
                >
                  📥 Install Plugin
                </button>
              ) : (
                <>
                  {selectedPlugin.enabled ? (
                    <button
                      className="btn-secondary btn-large"
                      onClick={() => handleDisable(selectedPlugin)}
                    >
                      ⏸️ Disable
                    </button>
                  ) : (
                    <button
                      className="btn-primary btn-large"
                      onClick={() => handleEnable(selectedPlugin)}
                    >
                      ▶️ Enable
                    </button>
                  )}
                  <button
                    className="btn-danger btn-large"
                    onClick={() => handleUninstall(selectedPlugin)}
                  >
                    🗑️ Uninstall
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PluginMarketplace;
