let held: string | null = 'demo-ring-token-0000';

export const vault = {
  read: async (): Promise<string | null> => held,
  write: async (token: string): Promise<void> => {
    held = token;
  },
  remove: async (): Promise<void> => {
    held = null;
  },
};
