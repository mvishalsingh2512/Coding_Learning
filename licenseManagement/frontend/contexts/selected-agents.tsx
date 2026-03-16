import React, { createContext, useContext, useState, ReactNode } from 'react';

interface Agent {
  id: string;
}

interface SelectedAgentContextType {
  selectedAgents: Agent[];
  setSelectedAgents: React.Dispatch<React.SetStateAction<Agent[]>>;
}

const SelectedAgentContext = createContext<SelectedAgentContextType | undefined>(undefined);

export const SelectedAgentProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [selectedAgents, setSelectedAgents] = useState<Agent[]>([]);

  return (
    <SelectedAgentContext.Provider value={{ selectedAgents, setSelectedAgents }}>
      {children}
    </SelectedAgentContext.Provider>
  );
};

export const useSelectedAgents = (): SelectedAgentContextType => {
  const context = useContext(SelectedAgentContext);
  if (!context) {
    throw new Error('useSelectedAgents must be used within a SelectedAgentProvider');
  }
  return context;
};
