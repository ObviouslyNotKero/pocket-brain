export const config = {
  webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID ?? '',
  sheetId: process.env.EXPO_PUBLIC_SHEET_ID ?? '',
  links: {
    hub: process.env.EXPO_PUBLIC_HUB_DOC_ID ?? '',
    journal: process.env.EXPO_PUBLIC_JOURNAL_DOC_ID ?? '',
    briefs: process.env.EXPO_PUBLIC_BRIEFS_DOC_ID ?? '',
    dayLog: process.env.EXPO_PUBLIC_DAY_LOG_SHEET_ID ?? '',
    macros: process.env.EXPO_PUBLIC_MACRO_SHEET_ID ?? '',
  },
};
