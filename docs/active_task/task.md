# Task: Fix CBOR Decode Error on P2P Block Receive

- [x] Investigate error source (`importFromCAR` in `FireproofService.js`)
- [ ] Investigate how blocks are sent (`deliverBlock` in `NetworkService.js`)
- [ ] Identify if the issue is Fireproof's `export` generating invalid CAR or Trystero mangling the payload
- [x] Fix the code (either encoding/decoding or correct export/import mechanisms)
- [/] Test the communication locally
- [ ] Commit fix
