# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

This repository is at its initial commit and contains no application code yet: only `README.md` (title only) and `.gitignore`. There are no build, lint, or test commands defined.

The `.gitignore` is the standard Next.js template (ignores `.next/`, `out/`, `.vercel`, `.env*`, TypeScript build info), so the app is expected to be a Next.js/TypeScript project, likely deployed on Vercel. Confirm the stack with the user before scaffolding rather than assuming.

## Updating this file

Once the project is scaffolded, replace this section with:
- The package manager and the actual dev/build/lint/test commands (including how to run a single test).
- A high-level architecture overview (routing, data layer, auth, external services) that spans multiple files.
