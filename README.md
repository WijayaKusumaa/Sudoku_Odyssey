# Sudoku Odyssey

Sudoku Odyssey is a fast, responsive web Sudoku game featuring 9 game modes, 6 difficulty tiers, progression levels, achievements, daily challenges, and persistent statistics.

## Features

- **9 Game Modes**: Classic, Killer, Diagonal, Hyper, Jigsaw, Mini 4×4, Samurai (5 overlapping grids), Daily Challenge, and Endless Mode
- **6 Difficulty Tiers**: Beginner, Easy, Medium, Hard, Expert, and Master
- **Smart Controls**: Keyboard navigation (Arrow keys, `Tab`, `1-9`, `Backspace`/`Delete`, `N` for notes, `Ctrl+Z`/`Ctrl+Y` for undo/redo, `Esc` to pause) and touch-friendly number pad
- **Helpful Tools**: Pencil notes, auto-fill valid candidates, peer note auto-removal, undo/redo history, and logical hints
- **Progression & Stats**: XP & rank tiers, daily streak tracking, achievement badges, and mode-by-mode statistics
- **Themes & Audio**: Dark, Cyber, and Light themes, procedural Web Audio sound effects, and optional ambient sound

## Local Development

```bash
npm install
npm run dev
```

## Lint & Production Build

```bash
npm run lint
npm run build
```

## GitHub Pages Deployment

This repository includes a GitHub Actions workflow at `.github/workflows/deploy.yml` that automatically lints, builds, and deploys `dist/` to GitHub Pages whenever you push to the `main` branch.

To enable it on GitHub:
1. Push this repository to GitHub with `main` as your default branch.
2. Open **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment → Source**, select **GitHub Actions**.

## License

Copyright (c) 2026 Wijaya Kusuma. All rights reserved.

Licensed under the [MIT License](LICENSE).
"# Sudoku_Odyssey" 
