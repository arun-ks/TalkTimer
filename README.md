# Conversation Timer

A mobile-friendly, browser-based tool for showing how much each of up to two people speaks during a conversation. The page is intended to be opened on a phone; no app download or account is needed.

## Features

- Start and stop a live session from one control.
- Target behavior: automatically identify up to two distinct speakers. The first detected voice is **RED** and the next distinct voice is **BLUE**. In the current prototype, speaker assignment is manual.
- Treat a third or otherwise unassigned voice as silence.
- Show each speaker's accumulated time and percentage, plus a scrollable timeline with one row per minute and one colored dot per second.
- Show a rolling live loudness histogram as feedback that the microphone is receiving sound. Only recent scalar volume measurements are kept in memory for the chart; audio samples are not saved.
- Show silence in white on the timeline.
- Allow a finished report to be shared as an image through the phone's share sheet, including WhatsApp when supported.
- Do not retain session data after the page is closed or refreshed.

## Three-second pause rule

When a recognized speaker pauses, the page waits for up to three seconds before deciding how to display the gap. If that speaker resumes in **less than three seconds**, the gap is counted in that speaker's tally. If the gap reaches three seconds, the gap is classified as silence and displayed as white. This avoids marking a short pause as silence. The exact boundary (a pause of exactly three seconds) is treated as silence in this draft.

## Overlapping speech

Only one speaker receives credit for any second. When the second voice starts while the first is speaking, the speaker who was already speaking when the overlap began keeps the credit during the overlap. When the overlap ends and only one recognized person continues, credit follows that remaining speaker. Any time attributed to an unassigned/third voice is silence.

## Privacy and processing

- Microphone audio is processed on the phone in the browser. Audio is not uploaded to a service.
- No speech-to-text or transcription is performed.
- The page does not create or save an audio recording. Audio exists only in short-lived memory buffers needed for live analysis; those buffers are discarded as processing advances.
- Session totals and timeline are held in page memory only. They are not saved to an account, database, or server.
- Sharing is user-initiated and shares only the report image, not microphone audio.
- Microphone access requires the user to grant permission and generally requires the page to be served over HTTPS.

## Proposed implementation

- **Web app:** React and TypeScript, built with Vite.
- **Microphone and timing:** Browser Media APIs and Web Audio API.
- **Speaker distinction:** An on-device machine-learning model running in the browser. This is not a cloud AI service and is not used to transcribe words. Simple voice-activity detection can distinguish speech from silence, but cannot reliably distinguish two people by itself.
- **Hosting:** A static HTTPS host such as GitHub Pages. The host serves the app files; conversation audio and session calculations remain on each phone.
- **Cost:** The proposed tools and static hosting can be used without usage-based service fees. App-store accounts are not needed for this browser version.

## Current prototype status

The local prototype is a single `index.html` page and does not require a framework or package installation. It currently detects audio level and speech activity, but speaker assignment is manual: the user taps RED or BLUE. Automatic speaker distinction is not implemented yet and needs an on-device diarization / speaker recognition model. The live loudness chart stores only a short rolling list of volume values in page memory. Session tallies and the timeline are also held only in memory.

## Limitations to validate

Speaker recognition is an estimate. Accuracy can be affected by room noise, distance from the phone, similar-sounding voices, fast turn-taking, and overlapping speech. A third voice may not always be reliably recognized as a third person, so treating it as silence is a target behavior that needs real-device evaluation. Browser microphone support, battery use, and report sharing should be checked on current iPhone and Android browsers.

## Decisions to confirm before implementation

1. Should the displayed percentage be each speaker's share of **speaking time only** (RED + BLUE total 100%), or their share of **the full session** (including silence)?
2. This draft gives the whole overlap interval to the speaker who was already talking when overlap began, then gives credit to the sole remaining speaker. Confirm that matches the intended overlap rule.
3. For a pause of exactly three seconds, this draft shows the entire gap as silence. Confirm that boundary if it matters for reporting.
