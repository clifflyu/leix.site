# Font sources

The fonts in `public/fonts/` are subset and instanced for this site. Source
files are kept here for reproducibility.

- Source Serif 4: https://fonts.google.com/specimen/Source+Serif+4 (OFL 1.1)
- Inter: https://fonts.google.com/specimen/Inter (OFL 1.1)

To rebuild the Source Serif subsets (requires `fonttools[woff]` and `brotli`):

```bash
python -m fontTools.varLib.instancer source-serif-4-latin-var.woff2 wght=400 opsz=20 -o ss4-400.ttf
python -m fontTools.varLib.instancer source-serif-4-latin-var.woff2 wght=600 opsz=36 -o ss4-600.ttf
python -m fontTools.subset ss4-400.ttf --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2199,U+2212,U+FEFF,U+FFFD" --flavor=woff2 --layout-features="kern,liga" --output-file=../../public/fonts/source-serif-4-latin-400.woff2
python -m fontTools.subset ss4-600.ttf --unicodes="U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2190-2199,U+2212,U+FEFF,U+FFFD" --flavor=woff2 --layout-features="kern,liga" --output-file=../../public/fonts/source-serif-4-latin-600.woff2
```
