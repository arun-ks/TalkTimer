# Conversation Timer

A mobile-friendly, browser-based tool for showing how much each of up to two people speaks during a conversation. The page is intended to be opened on a phone; no app download or account is needed.

## Features

- Start and stop a live session from one control.
- Automatically identify up to two distinct speaker groups on-device. The first voice group is **RED** and the next is **BLUE**; additional voice groups are left out of the tally.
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

- **Web app:** TypeScript and Vite, served as a static page.
- **Microphone and timing:** Browser Media APIs and Web Audio API.
- **Speaker distinction:** Pyannote segmentation and WeSpeaker voice embeddings via ONNX Runtime Web, running in the browser. This is on-device machine learning, not a cloud AI service, and it does not transcribe words.
- **Hosting:** A static HTTPS host such as GitHub Pages. The host serves the app files; conversation audio and session calculations remain on each phone.
- **Cost:** The proposed tools and static hosting can be used without usage-based service fees. App-store accounts are not needed for this browser version.

## Current implementation

The browser captures 16 kHz mono audio in one-second chunks. A local segmentation model finds speech and overlap; a local embedding model groups voice samples. Inference uses a sliding ten-second window, so the display can lag the conversation by a few seconds. Audio is held in memory only for analysis, with a 15-second buffer limit; samples are discarded as windows are processed. No audio is written to disk, uploaded, or passed to speech recognition. Totals, embeddings, and the timeline live only for the current page session. Each phone has its own independent session and does not share calculations or state with other phones.

The timeline has one row for each minute, with 60 one-second dots. A pause shorter than three actual seconds is credited to the speaker who held the floor before it; a gap of three seconds or longer is white. During overlap, time is credited to the speaker who was talking when the overlap started. Speaker percentages are shares of identified participant speaking time; silence is excluded.

The microphone-level chart keeps a rolling five-second history of volume measurements only. The report share action creates an image on-device and opens the phone's share sheet; if file sharing is unavailable, it downloads a PNG.

## Limitations to validate

Speaker recognition is an estimate. Accuracy can be affected by room noise, distance from the phone, similar-sounding voices, fast turn-taking, and overlapping speech. A third voice may not always be reliably recognized as a third person, so treating it as silence is a target behavior that needs real-device evaluation. Browser microphone support, battery use, and report sharing should be checked on current iPhone and Android browsers.

## Implementation notes

- On first use, the app downloads approximately 8 MB of model weights from its own site. Later visits can use the browser cache. A network connection is needed for the first load unless the user has already cached the app and models.
- The app is hosted as a static GitHub Pages site. GitHub Pages is available on GitHub Free for public repositories; private repositories require a plan that supports Pages. Published Pages sites are publicly reachable, even when the source repository is private and the plan allows private Pages.
- Voice grouping is probabilistic. A third voice may resemble one of the two participants and be misclassified; overlapping speech, similar voices, noise, and phone placement can reduce accuracy. Treat totals as an estimate and validate on the intended phones and rooms.
- The application code adapts the MIT-licensed Ronda diarization engine; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) and [THIRD_PARTY_LICENSE_RONDA.txt](THIRD_PARTY_LICENSE_RONDA.txt). The models retain their upstream licenses.
