# Paws

Fall asleep to real dogs sleeping. Long, slow recordings of real dogs breathing, sighing and snoring, with an optional rain or fireplace bed and a sleep timer. Real dogs only: no AI video or sound, ever.

- `index.html`: the whole site, no build step.
- `nap-state/index.json`: which naps each dog has (written by the farm).
- `tools/media-worker/worker.js`: the `paws-media-gate` Cloudflare Worker in front of the private R2 bucket.

See `CONTEXT.md` for the rules and how to add a dog.

## Add a dog
1. Add an entry to `DOGS` in `index.html` with `"needsNap":true` and `"needsCover":true`.
2. When Kevin's cover still arrives, put it at `dogs/<slug>/cover.jpg`, set `cover`, and remove `needsCover`.
3. The dog appears once the farm lists a finished nap for it in `nap-state/index.json`.
