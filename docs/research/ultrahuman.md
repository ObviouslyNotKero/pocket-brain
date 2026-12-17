# Ultrahuman Ring data

All pages were read on 2026-12-18. No account, token or ring was used.

## Answer

Yes, without a partner key, according to Ultrahuman's docs. Create a personal API token, paste it into Settings, and let the phone call the API directly. No server is needed and no secret goes in the repo or APK. If that fails, read Health Connect, which has no recovery score.

## The official API

| Route | For | Login | Fits |
|---|---|---|---|
| Personal token | Your own data [1] | Pasted token [1] | Yes |
| OAuth app | Other users' data [1][2] | Client ID and secret [1][2] | No |
| MCP server | AI assistants [1] | PKCE, no secret [1][3] | Possibly |

The API docs are named UltraSignal (v1.0, Live) [1]. The UltraSignal developer kit is separate, needs an application [4] and is not needed here.

**Request [1]**

`GET https://partner.ultrahuman.com/api/v1/partner/daily_metrics?date=YYYY-MM-DD`

- The documented header is the bare token, without `Bearer`.
- Leave out `email` to get your own data.
- `start_epoch` and `end_epoch` can replace `date`, for at most 7 days per call.
- A call without a token returned 401, so it is live.

**Response.** The docs example has `data.metrics["YYYY-MM-DD"]`, a list of `{ type, object }` [1]:

| Metric | `type` and field | Unit |
|---|---|---|
| Sleep | `sleep`: `details.quick_metrics`, type `total_sleep` | seconds |
| Sleep score | `sleep`: `score` | score |
| Recovery | `recovery_index`: `value` | score |
| HRV | `avg_sleep_hrv`: `value` | ms, from `hrv` |
| Resting heart rate | `sleep_rhr`: `value` | BPM, from `night_rhr` |
| Skin temperature | `temp`: `values`; `temperature_deviation`: `value` | °C |
| Steps | `steps`: `total` | steps |

**Limits and cost**

- The docs give no total history limit, personal token lifetime or request limit [1]. The terms ban excessive use [5].
- Access is unpaid, and Ultrahuman can change or revoke it [5].
- The terms require crediting Ultrahuman, ban sharing the data and limit storage to what is needed [5]. Keep ring data out of the Sheet at first.

**OAuth.** It is documented for server-side apps and sends a client secret. PKCE is not mentioned. Access tokens last a week [1]. An APK cannot hide a secret, so avoid this route.

**MCP.** Its metadata allows clients with no secret and requires S256 PKCE [3]. Whether it accepts this app's redirect address is untested.

## Health Connect

- The Play listing says the app syncs with Health Connect, without listing data types or a clear direction [6].
- Unconfirmed: a third-party vendor says it writes sleep, HRV, heart rate, temperature and SpO2 [7]. Steps and resting heart rate are unknown.
- Health Connect has types for sleep, HRV (RMSSD), resting heart rate, skin temperature and steps. It has none for recovery [8]. Skin temperature is stored as changes from a baseline.

Reading it needs:

- **Library:** `react-native-health-connect@5.2.0`, released 2026-12-09. Pin it. The latest version, 6.0.0, needs React Native 0.89 and SDK 58 uses 0.88 [9][10].
- **Build:** a development build with the library's config plugin and `minSdkVersion` 26 [9].
- **Phone:** Android 9 or later. Before Android 14, Health Connect is a separate app [11].
- **Permissions:** `READ_SLEEP`, `READ_HEART_RATE_VARIABILITY`, `READ_RESTING_HEART_RATE`, `READ_SKIN_TEMPERATURE`, `READ_STEPS` [8]. A Play release also needs a health data declaration [8].
- **Limits:** 30 days before the first grant, unless the history permission is granted. Background reads need another permission [12]. Expo background tasks run at most every 15 minutes, when Android chooses [13]. Reading on open avoids this.
- **Steps:** filter by Ultrahuman's package, or phone steps may be included [12].

## Export

I found no official CSV or Google Sheet export. The privacy policy offers a portable copy on request by email [14].

## Recommended steps

1. Sign in at https://vision.ultrahuman.com/developer-docs with the ring account's email.
2. Read the API terms, then create a personal API token.
3. Paste it into Pocket brain's Settings. Never put it in the repo, `.env` or Sheet. If it leaks, delete it in the portal.

The app should keep the token in `expo-secure-store`, which encrypts it [15], fetch on open and cache each day.

Fallback: turn on Health Connect in the Ultrahuman app and check which types it writes.

## Unverified until tried

- Whether every account can create a token. A third-party project suggests not [16].
- Token lifetime, request limits and oldest available day.
- Whether live responses match the example, including missing metrics.
- What Ultrahuman writes to Health Connect.

## Proposed type

```ts
export type RingDay = {
  date: string;
  source: 'ultrahuman-api' | 'health-connect';
  sleepMinutes: number | null;
  sleepScore: number | null;
  recoveryScore: number | null;
  hrvMs: number | null;
  restingHeartRateBpm: number | null;
  skinTempC: number | null;
  skinTempDeviationC: number | null;
  steps: number | null;
};
```

`date` is the local day you woke up, as `YYYY-MM-DD`. Both scores are null from Health Connect. `skinTempC` is the day's average. Do not mix sources in one trend, as their methods may differ.

## Sources

1. https://vision.ultrahuman.com/developer-docs (all tabs, partly from the page's public script)
2. https://www.ultrahuman.com/blog/accessing-the-ultrahuman-partnership-api/
3. https://api.ultrahuman.com/.well-known/oauth-authorization-server
4. https://www.ultrahuman.com/us/ultrasignal/
5. https://ultrahumanapp.notion.site/API-Agreement-for-Developers-and-Partners-120755317a9180999ce3edcfc1047f58
6. https://play.google.com/store/apps/details?id=com.ultrahuman.android
7. https://sahha.ai/integrations/ultrahuman/ (third party)
8. https://developer.android.com/health-and-fitness/health-connect/data-types
9. https://github.com/matinzd/react-native-health-connect and its npm entry
10. https://docs.expo.dev/versions/v58.0.0/
11. https://developer.android.com/health-and-fitness/health-connect/get-started
12. https://developer.android.com/health-and-fitness/health-connect/read-data
13. https://docs.expo.dev/versions/v58.0.0/sdk/background-task/
14. https://www.ultrahuman.com/global/privacyPolicy/
15. https://docs.expo.dev/versions/v58.0.0/sdk/securestore/
16. https://github.com/vinistoisr/gains-of-thrones (third party)
