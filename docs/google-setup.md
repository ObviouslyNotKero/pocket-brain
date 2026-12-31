# Google setup

The app has no server. It signs in on your phone and talks to your own files, so it needs a Google Cloud project that belongs to you. Do this once.

Use **Personal mode** if you are the only person who will use the app. Google says these apps work only for the account that made them, need no verification, show no "unverified app" screen and [have no 7 day limit](https://support.google.com/cloud/answer/15549945). You pick it when the project is new. An External project can't be switched to Personal later, so make a new project instead.

## Checklist

1. Choose your Android package name, such as `com.yourname.pocketbrain`, and set it as `ANDROID_PACKAGE` (see the README).
2. Get the SHA-1 of your signing key. For EAS, run `npx eas-cli@latest credentials -p android` and make a keystore if there isn't one. If the project has an Android client with a SHA-1 that starts with `5E:8F:16:06`, that is the public debug key. Delete it once no phone uses a laptop build.
3. On your computer, sign in to Google with the same account you use on your phone. Open the [Personal mode page](https://console.cloud.google.com/auth/overview/personal) and create a new project.
4. Choose **Web application** as the application type and continue. The app needs no redirect address. Copy the client ID. You don't need the client secret, so never put it in the app.
5. In the same project, open **Google Auth Platform > Clients > Create client**, choose **Android** and enter the package name and SHA-1 from steps 1 and 2. You don't need to copy this client ID.
6. Turn on these three APIs in the same project: [Google Sheets API](https://console.cloud.google.com/apis/library/sheets.googleapis.com), [Google Docs API](https://console.cloud.google.com/apis/library/docs.googleapis.com) and [Google Calendar API](https://console.cloud.google.com/apis/library/calendar-json.googleapis.com). The app doesn't use the Drive API.
7. Open **Google Auth Platform > Data Access > Add or remove scopes** and add the four scopes below. If a Personal project doesn't show this page, skip this step.
8. Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` to the **web** client ID from step 4, then build and install the app.
9. Sign in and allow Google Sheets. The app asks for Docs or Calendar when you turn on something that needs them. Tick every box Google shows, or that feature stays off.

## Scopes

| Scope | Why the app needs it | Google's class |
| --- | --- | --- |
| `https://www.googleapis.com/auth/spreadsheets` | Read and add rows for workouts, the day log and food | [Sensitive](https://developers.google.com/workspace/sheets/api/scopes) |
| `https://www.googleapis.com/auth/documents` | Read tasks and the journal, tick tasks and add captures | [Sensitive](https://developers.google.com/workspace/docs/api/auth) |
| `https://www.googleapis.com/auth/calendar.events.readonly` | Show today's events, read only | [Sensitive](https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification) |
| `https://www.googleapis.com/auth/calendar.calendarlist.readonly` | Find which calendars you have switched on, read only | Not stated in [Google's list](https://developers.google.com/workspace/calendar/api/auth). The Data Access page shows it |

None of the Sheets, Docs or Calendar events scopes is restricted. The narrower `drive.file` scope is not sensitive, but it only covers files the app made or files you [pick in Google's own file picker](https://developers.google.com/workspace/drive/picker/guides/overview-desktop). A pasted link doesn't count, so the app couldn't open your existing files with it. The read-only Sheets and Docs scopes can't save anything.

## If you use an External project

Choose External only if other people will use your build. Set it up on the **Branding**, **Audience**, **Data Access** and **Clients** pages of Google Auth Platform.

- **Testing:** add each person, including yourself, as a test user on the Audience page (100 at most). Each permission [ends 7 days after you give it](https://support.google.com/cloud/answer/15549945), so you allow access again every week.
- **In production, not verified:** press **Publish app** on the Audience page. Google [doesn't require verification for under 100 users](https://support.google.com/cloud/answer/13464323). You see an "unverified app" warning that you can click through, and the project can have 100 new users in its whole life. Google ties the 7 day limit to Testing only, so it should end. Sign out and in again after publishing, because a permission given in Testing keeps its 7 days.
- Google [requires a home page and privacy policy link](https://support.google.com/cloud/answer/15549049) for External apps in production. Publish app can stay greyed out until Branding is complete.

## If something goes wrong

- **DEVELOPER_ERROR or code 10:** the app and the project don't match. Check that the Android client has the exact package name and the SHA-1 (not SHA-256) of the key that signed this build, that both clients are in one project, and that the app has the web client ID. A new signing key needs another Android client. Changes can take from 5 minutes to a few hours. `npx @react-native-google-signin/config-doctor` can [check the APK](https://react-native-google-signin.github.io/docs/troubleshooting).
- **Access blocked:** in Personal mode, sign in with the account that made the project (`client_user_mismatch` means it is another one). In Testing, add the account as a test user.
- **Signed out after 7 days:** the project is External and in Testing. Make a Personal project, or publish it.
- **"This Google API is not turned on":** do step 6 in the same project as the clients, then wait a few minutes.
- **A feature stays off:** a box was left unticked. Tap Allow access and tick them all. If there is no such button, sign out and in again.
