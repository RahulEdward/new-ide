import React, { useState } from 'react';
import styled from 'styled-components';

interface SettingsPanelProps {
  visible: boolean;
  onClose: () => void;
}

const SettingsContainer = styled.div<{ $visible: boolean }>`
  position: fixed;
  top: 0;
  right: ${props => props.$visible ? '0' : '-600px'};
  width: 600px;
  height: 100vh;
  background: var(--bg-primary);
  border-left: 1px solid var(--border-primary);
  box-shadow: -2px 0 8px rgba(0, 0, 0, 0.3);
  transition: right 0.3s ease;
  z-index: 10000;
  display: flex;
  flex-direction: column;
`;

const SettingsHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--border-primary);
  background: var(--bg-secondary);
`;

const HeaderTitle = styled.h2`
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
`;

const CloseButton = styled.button`
  width: 32px;
  height: 32px;
  border: none;
  background: transparent;
  border-radius: 4px;
  cursor: pointer;
  color: var(--text-secondary);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;

  &:hover {
    background: var(--bg-tertiary);
    color: var(--text-primary);
  }

  svg {
    width: 16px;
    height: 16px;
  }
`;

const SettingsContent = styled.div`
  flex: 1;
  overflow-y: auto;
  display: flex;

  &::-webkit-scrollbar {
    width: 8px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: var(--border-primary);
    border-radius: 4px;
  }
`;

const Sidebar = styled.div`
  width: 180px;
  background: var(--bg-secondary);
  border-right: 1px solid var(--border-primary);
  padding: 8px 0;
`;

const SidebarItem = styled.button<{ $active: boolean }>`
  width: 100%;
  padding: 10px 20px;
  border: none;
  background: ${props => props.$active ? 'var(--bg-tertiary)' : 'transparent'};
  color: ${props => props.$active ? 'var(--text-primary)' : 'var(--text-secondary)'};
  text-align: left;
  font-size: 13px;
  cursor: pointer;
  transition: all 0.15s ease;
  border-left: 2px solid ${props => props.$active ? 'var(--color-primary)' : 'transparent'};

  &:hover {
    background: var(--bg-tertiary);
    color: var(--text-primary);
  }
`;

const ContentArea = styled.div`
  flex: 1;
  padding: 24px;
`;

const Section = styled.div`
  margin-bottom: 32px;
`;

const SectionTitle = styled.h3`
  margin: 0 0 16px 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--text-primary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
`;

const SettingItem = styled.div`
  margin-bottom: 20px;
`;

const SettingLabel = styled.label`
  display: block;
  margin-bottom: 8px;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-primary);
`;

const SettingDescription = styled.div`
  font-size: 12px;
  color: var(--text-secondary);
  margin-bottom: 8px;
  line-height: 1.5;
`;

const Select = styled.select`
  width: 100%;
  padding: 8px 12px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: 4px;
  color: var(--text-primary);
  font-size: 13px;
  cursor: pointer;
  outline: none;

  &:focus {
    border-color: var(--color-primary);
  }
`;

const Input = styled.input`
  width: 100%;
  padding: 8px 12px;
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: 4px;
  color: var(--text-primary);
  font-size: 13px;
  outline: none;

  &:focus {
    border-color: var(--color-primary);
  }
`;

const Checkbox = styled.input`
  margin-right: 8px;
  cursor: pointer;
`;

const CheckboxLabel = styled.label`
  display: flex;
  align-items: center;
  font-size: 13px;
  color: var(--text-primary);
  cursor: pointer;
  margin-bottom: 8px;
`;

const ThemeGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
`;

const ThemeCard = styled.div<{ $active: boolean }>`
  padding: 16px;
  background: var(--bg-secondary);
  border: 2px solid ${props => props.$active ? 'var(--color-primary)' : 'var(--border-primary)'};
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    border-color: var(--color-primary);
  }
`;

const ThemeName = styled.div`
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary);
  margin-bottom: 8px;
`;

const ThemePreview = styled.div`
  display: flex;
  gap: 4px;
  height: 24px;
`;

const ColorBox = styled.div<{ color: string }>`
  flex: 1;
  background: ${props => props.color};
  border-radius: 2px;
`;

const Button = styled.button`
  padding: 8px 16px;
  background: var(--color-primary);
  color: #ffffff;
  border: none;
  border-radius: 4px;
  font-size: 13px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    background: var(--color-primary-hover);
  }
`;

const SecondaryButton = styled(Button)`
  background: var(--bg-secondary);
  color: var(--text-primary);
  border: 1px solid var(--border-primary);

  &:hover {
    background: var(--bg-tertiary);
  }
`;

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ visible, onClose }) => {
  const [activeTab, setActiveTab] = useState('appearance');
  const [theme, setTheme] = useState('dark');
  const [fontSize, setFontSize] = useState('14');
  const [fontFamily, setFontFamily] = useState('JetBrains Mono');
  const [autoSave, setAutoSave] = useState(true);
  const [formatOnSave, setFormatOnSave] = useState(true);
  const [minimap, setMinimap] = useState(true);
  const [lineNumbers, setLineNumbers] = useState(true);

  const renderContent = () => {
    switch (activeTab) {
      case 'appearance':
        return (
          <>
            <Section>
              <SectionTitle>Theme</SectionTitle>
              <ThemeGrid>
                <ThemeCard $active={theme === 'dark'} onClick={() => setTheme('dark')}>
                  <ThemeName>Dark</ThemeName>
                  <ThemePreview>
                    <ColorBox color="#1e1e1e" />
                    <ColorBox color="#252526" />
                    <ColorBox color="#ff8c00" />
                  </ThemePreview>
                </ThemeCard>
                <ThemeCard $active={theme === 'light'} onClick={() => setTheme('light')}>
                  <ThemeName>Light</ThemeName>
                  <ThemePreview>
                    <ColorBox color="#ffffff" />
                    <ColorBox color="#f3f3f3" />
                    <ColorBox color="#ff8c00" />
                  </ThemePreview>
                </ThemeCard>
                <ThemeCard $active={theme === 'high-contrast'} onClick={() => setTheme('high-contrast')}>
                  <ThemeName>High Contrast</ThemeName>
                  <ThemePreview>
                    <ColorBox color="#000000" />
                    <ColorBox color="#1e1e1e" />
                    <ColorBox color="#00ff00" />
                  </ThemePreview>
                </ThemeCard>
                <ThemeCard $active={theme === 'system'} onClick={() => setTheme('system')}>
                  <ThemeName>System Theme</ThemeName>
                  <ThemePreview>
                    <ColorBox color="#2d2d30" />
                    <ColorBox color="#3e3e42" />
                    <ColorBox color="#ff8c00" />
                  </ThemePreview>
                </ThemeCard>
              </ThemeGrid>
            </Section>

            <Section>
              <SectionTitle>Font</SectionTitle>
              <SettingItem>
                <SettingLabel>Font Family</SettingLabel>
                <Select value={fontFamily} onChange={(e) => setFontFamily(e.target.value)}>
                  <option value="JetBrains Mono">JetBrains Mono</option>
                  <option value="Fira Code">Fira Code</option>
                  <option value="Consolas">Consolas</option>
                  <option value="Monaco">Monaco</option>
                  <option value="Courier New">Courier New</option>
                </Select>
              </SettingItem>
              <SettingItem>
                <SettingLabel>Font Size</SettingLabel>
                <Select value={fontSize} onChange={(e) => setFontSize(e.target.value)}>
                  <option value="12">12px</option>
                  <option value="13">13px</option>
                  <option value="14">14px (Default)</option>
                  <option value="15">15px</option>
                  <option value="16">16px</option>
                  <option value="18">18px</option>
                </Select>
              </SettingItem>
            </Section>

            <Section>
              <SectionTitle>Display</SectionTitle>
              <CheckboxLabel>
                <Checkbox type="checkbox" checked={minimap} onChange={(e) => setMinimap(e.target.checked)} />
                Show Minimap
              </CheckboxLabel>
              <CheckboxLabel>
                <Checkbox type="checkbox" checked={lineNumbers} onChange={(e) => setLineNumbers(e.target.checked)} />
                Show Line Numbers
              </CheckboxLabel>
            </Section>
          </>
        );

      case 'editor':
        return (
          <>
            <Section>
              <SectionTitle>File Handling</SectionTitle>
              <CheckboxLabel>
                <Checkbox type="checkbox" checked={autoSave} onChange={(e) => setAutoSave(e.target.checked)} />
                Auto Save
              </CheckboxLabel>
              <SettingDescription>Automatically save files after a delay</SettingDescription>
              
              <CheckboxLabel>
                <Checkbox type="checkbox" checked={formatOnSave} onChange={(e) => setFormatOnSave(e.target.checked)} />
                Format On Save
              </CheckboxLabel>
              <SettingDescription>Automatically format code when saving</SettingDescription>
            </Section>

            <Section>
              <SectionTitle>Tab Settings</SectionTitle>
              <SettingItem>
                <SettingLabel>Tab Size</SettingLabel>
                <Select defaultValue="4">
                  <option value="2">2 spaces</option>
                  <option value="4">4 spaces</option>
                  <option value="8">8 spaces</option>
                </Select>
              </SettingItem>
              <CheckboxLabel>
                <Checkbox type="checkbox" defaultChecked />
                Insert Spaces
              </CheckboxLabel>
            </Section>
          </>
        );

      case 'ai':
        return (
          <>
            <Section>
              <SectionTitle>AI Provider</SectionTitle>
              <SettingItem>
                <SettingLabel>AI Service</SettingLabel>
                <Select defaultValue="openai">
                  <option value="openai">OpenAI</option>
                  <option value="anthropic">Anthropic Claude</option>
                  <option value="local">Local Model</option>
                  <option value="custom">Custom API</option>
                </Select>
              </SettingItem>
              <SettingItem>
                <SettingLabel>API Key</SettingLabel>
                <Input type="password" placeholder="Enter your API key" />
              </SettingItem>
              <SettingItem>
                <SettingLabel>Model</SettingLabel>
                <Select defaultValue="gpt-4">
                  <option value="gpt-4">GPT-4</option>
                  <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                  <option value="claude-3">Claude 3</option>
                </Select>
              </SettingItem>
            </Section>

            <Section>
              <SectionTitle>AI Features</SectionTitle>
              <CheckboxLabel>
                <Checkbox type="checkbox" defaultChecked />
                Enable Code Completion
              </CheckboxLabel>
              <CheckboxLabel>
                <Checkbox type="checkbox" defaultChecked />
                Enable Code Explanation
              </CheckboxLabel>
              <CheckboxLabel>
                <Checkbox type="checkbox" defaultChecked />
                Enable Auto-Refactoring Suggestions
              </CheckboxLabel>
            </Section>
          </>
        );

      case 'shortcuts':
        return (
          <>
            <Section>
              <SectionTitle>Keyboard Shortcuts</SectionTitle>
              <SettingDescription>Customize your keyboard shortcuts</SettingDescription>
              <div style={{ marginTop: '16px' }}>
                <Button>Open Keyboard Shortcuts Editor</Button>
              </div>
            </Section>
          </>
        );

      case 'about':
        return (
          <>
            <Section>
              <SectionTitle>About R-Code</SectionTitle>
              <div style={{ marginBottom: '16px' }}>
                <div style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '8px' }}>R-Code IDE</div>
                <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px' }}>Version 1.0.0</div>
                <div style={{ fontSize: '13px', lineHeight: '1.6', color: 'var(--text-secondary)' }}>
                  A modern, AI-powered code editor built with Electron, React, and TypeScript.
                  Supporting 150+ programming languages with integrated AI assistance.
                </div>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <Button>Check for Updates</Button>
                <SecondaryButton>View License</SecondaryButton>
              </div>
            </Section>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <SettingsContainer $visible={visible}>
      <SettingsHeader>
        <HeaderTitle>Settings</HeaderTitle>
        <CloseButton onClick={onClose}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </CloseButton>
      </SettingsHeader>

      <SettingsContent>
        <Sidebar>
          <SidebarItem $active={activeTab === 'appearance'} onClick={() => setActiveTab('appearance')}>
            Appearance
          </SidebarItem>
          <SidebarItem $active={activeTab === 'editor'} onClick={() => setActiveTab('editor')}>
            Editor
          </SidebarItem>
          <SidebarItem $active={activeTab === 'ai'} onClick={() => setActiveTab('ai')}>
            AI Assistant
          </SidebarItem>
          <SidebarItem $active={activeTab === 'shortcuts'} onClick={() => setActiveTab('shortcuts')}>
            Shortcuts
          </SidebarItem>
          <SidebarItem $active={activeTab === 'about'} onClick={() => setActiveTab('about')}>
            About
          </SidebarItem>
        </Sidebar>

        <ContentArea>
          {renderContent()}
        </ContentArea>
      </SettingsContent>
    </SettingsContainer>
  );
};

export default SettingsPanel;
