# Strategy — Draw the Cutest Puppy

The judge compares images pairwise and weighs, in order: (1) cuteness at
first glance, (2) craft, (3) originality, (4) theme fit.

- **Cuteness first:** a front-facing puppy face fills most of the frame, so
  the "aww" hits instantly. Oversized glossy eyes with big highlights,
  long floppy ears, a pink nose, a tongue peeking out, and blush cheeks —
  every classic cute cue, none of them subtle.
- **Craft:** warm cream palette with a soft radial glow, a red polka-dot
  bandana for a colour accent, paws anchoring the bottom, and small
  background details (bokeh, paw prints, hearts, a flower) that add charm
  without competing with the face. The program supersamples 2x and
  anti-aliases every shape, so edges are smooth.
- **Originality:** the whole picture is drawn procedurally by the program
  itself (custom rasterizer + PNG encoder, no image assets, no copied art).
  The combination — bandana + flower + tongue-out happy expression — is a
  distinctive take rather than a generic puppy portrait.
- **Theme fit:** unambiguously a cute puppy, drawn with code, exactly the
  brief. No text, no explanation — the image does the talking.
