import React, { useState, useEffect } from 'react';
import { useGit } from '../../contexts/GitContext';
import './GitPanel.css';

export const GitPanel: React.FC = () => {
  const {
    status,
    branches,
    remotes,
    commits,
    isRepository,
    isLoading,
    error,
    refreshStatus,
    stageFile,
    unstageFile,
    stageAll,
    commit,
    push,
    pull,
    createBranch,
    switchBranch,
  } = useGit();

  const [commitMessage, setCommitMessage] = useState('');
  const [newBranchName, setNewBranchName] = useState('');
  const [activeTab, setActiveTab] = useState<'changes' | 'history' | 'branches'>('changes');

  useEffect(() => {
    if (isRepository) {
      refreshStatus();
    }
  }, [isRepository]);

  const handleCommit = async () => {
    if (!commitMessage.trim()) {
      alert('Please enter a commit message');
      return;
    }

    try {
      await commit(commitMessage);
      setCommitMessage('');
      await refreshStatus();
    } catch (error) {
      console.error('Commit failed:', error);
    }
  };

  const handleCreateBranch = async () => {
    if (!newBranchName.trim()) {
      alert('Please enter a branch name');
      return;
    }

    try {
      await createBranch(newBranchName);
      setNewBranchName('');
    } catch (error) {
      console.error('Create branch failed:', error);
    }
  };

  if (!isRepository) {
    return (
      <div className="git-panel">
        <div className="git-not-initialized">
          <h3>📁 Not a Git Repository</h3>
          <p>Initialize Git to start version control</p>
          <button className="btn-primary">Initialize Repository</button>
        </div>
      </div>
    );
  }

  return (
    <div className="git-panel">
      {/* Header */}
      <div className="git-header">
        <h3>🔀 Git</h3>
        <div className="git-actions">
          <button onClick={() => refreshStatus()} disabled={isLoading} title="Refresh">
            🔄
          </button>
          <button onClick={() => pull()} disabled={isLoading} title="Pull">
            ⬇️
          </button>
          <button onClick={() => push()} disabled={isLoading} title="Push">
            ⬆️
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div className="git-error">
          ⚠️ {error}
        </div>
      )}

      {/* Current Branch */}
      {status && (
        <div className="git-branch-info">
          <span className="branch-icon">🌿</span>
          <span className="branch-name">{status.current}</span>
          {status.ahead > 0 && <span className="ahead">↑{status.ahead}</span>}
          {status.behind > 0 && <span className="behind">↓{status.behind}</span>}
        </div>
      )}

      {/* Tabs */}
      <div className="git-tabs">
        <button
          className={activeTab === 'changes' ? 'active' : ''}
          onClick={() => setActiveTab('changes')}
        >
          Changes {status && (status.modified.length + status.staged.length) > 0 && 
            `(${status.modified.length + status.staged.length})`}
        </button>
        <button
          className={activeTab === 'history' ? 'active' : ''}
          onClick={() => setActiveTab('history')}
        >
          History
        </button>
        <button
          className={activeTab === 'branches' ? 'active' : ''}
          onClick={() => setActiveTab('branches')}
        >
          Branches ({branches.length})
        </button>
      </div>

      {/* Tab Content */}
      <div className="git-content">
        {activeTab === 'changes' && (
          <div className="git-changes">
            {/* Staged Files */}
            {status && status.staged.length > 0 && (
              <div className="file-section">
                <div className="section-header">
                  <h4>📦 Staged Changes ({status.staged.length})</h4>
                  <button onClick={() => stageAll()} className="btn-small">
                    Unstage All
                  </button>
                </div>
                <div className="file-list">
                  {status.staged.map((file) => (
                    <div key={file} className="file-item staged">
                      <span className="file-status">M</span>
                      <span className="file-name">{file}</span>
                      <button onClick={() => unstageFile(file)} className="btn-icon">
                        ➖
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Modified Files */}
            {status && status.modified.length > 0 && (
              <div className="file-section">
                <div className="section-header">
                  <h4>📝 Changes ({status.modified.length})</h4>
                  <button onClick={() => stageAll()} className="btn-small">
                    Stage All
                  </button>
                </div>
                <div className="file-list">
                  {status.modified.map((file) => (
                    <div key={file} className="file-item modified">
                      <span className="file-status">M</span>
                      <span className="file-name">{file}</span>
                      <button onClick={() => stageFile(file)} className="btn-icon">
                        ➕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Untracked Files */}
            {status && status.untracked && status.untracked.length > 0 && (
              <div className="file-section">
                <div className="section-header">
                  <h4>❓ Untracked ({status.untracked.length})</h4>
                </div>
                <div className="file-list">
                  {status.untracked.map((file) => (
                    <div key={file} className="file-item untracked">
                      <span className="file-status">U</span>
                      <span className="file-name">{file}</span>
                      <button onClick={() => stageFile(file)} className="btn-icon">
                        ➕
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Commit Section */}
            {status && status.staged.length > 0 && (
              <div className="commit-section">
                <textarea
                  className="commit-message"
                  placeholder="Commit message..."
                  value={commitMessage}
                  onChange={(e) => setCommitMessage(e.target.value)}
                  rows={3}
                />
                <button
                  className="btn-primary btn-commit"
                  onClick={handleCommit}
                  disabled={!commitMessage.trim() || isLoading}
                >
                  ✓ Commit
                </button>
              </div>
            )}

            {/* No Changes */}
            {status && status.staged.length === 0 && status.modified.length === 0 && (
              <div className="no-changes">
                <p>✨ No changes</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="git-history">
            {commits.length > 0 ? (
              <div className="commit-list">
                {commits.map((commit) => (
                  <div key={commit.hash} className="commit-item">
                    <div className="commit-header">
                      <span className="commit-hash">{commit.hash.substring(0, 7)}</span>
                      <span className="commit-date">{new Date(commit.date).toLocaleDateString()}</span>
                    </div>
                    <div className="commit-message">{commit.message}</div>
                    <div className="commit-author">{commit.author}</div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-commits">
                <p>📜 No commits yet</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'branches' && (
          <div className="git-branches">
            {/* Create Branch */}
            <div className="create-branch">
              <input
                type="text"
                placeholder="New branch name..."
                value={newBranchName}
                onChange={(e) => setNewBranchName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleCreateBranch()}
              />
              <button onClick={handleCreateBranch} className="btn-primary">
                + Create
              </button>
            </div>

            {/* Branch List */}
            <div className="branch-list">
              {branches.map((branch) => (
                <div
                  key={branch.name}
                  className={`branch-item ${branch.current ? 'current' : ''}`}
                >
                  <span className="branch-icon">{branch.current ? '✓' : '○'}</span>
                  <span className="branch-name">{branch.name}</span>
                  {!branch.current && (
                    <button
                      onClick={() => switchBranch(branch.name)}
                      className="btn-small"
                    >
                      Switch
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
