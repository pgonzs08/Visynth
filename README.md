# Visynth

This is a simple web synthesizer and music visualizer.

## Development

Requires Node 22.12 or later (`.nvmrc` pins the recommended version).

```bash
npm install
npm run dev      # local server
npm test         # unit tests
npm run build    # type-check and build to dist/
```

## Deployment

Visynth is a static site. On any hosting platform:

- Build command: `npm run build`
- Output directory: `dist`
- Node version: 22.12 or later (see `.nvmrc`)

The build uses relative paths, so it also works from a subdirectory. Serve it over HTTPS:
browsers require it for MIDI keyboards.

## Resources

- [p5.js 2.0](https://beta.p5js.org/)
- [p5.js Reference](https://p5js.org/reference/)
