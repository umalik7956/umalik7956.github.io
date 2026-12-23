# umalik7956.github.io

Personal portfolio of Umar Malik, M.Sc. student in materials engineering.

**Live site:** https://umalik7956.github.io (English) · https://umalik7956.github.io/de/ (German)

The site is generated with Python and Jinja2 and served as static files.

## Change something

1. Edit the text in `src/content.py` and its German version in `src/german.py`.
2. Build and check:

   ```
   pip install -r requirements.txt
   python build.py
   ```

The build stops and says why if a text has no German version, a link points
nowhere or a file is missing.

## Files

| Path | What it is |
| --- | --- |
| `build.py` | Builds `index.html`, `de/index.html` and `sitemap.xml`, and renews the security policy of the hand-written pages |
| `src/content.py` | Experience, projects, skills and education |
| `src/german.py` | German wording |
| `src/translate.py`, `src/check.py` | Translation and the build checks |
| `src/lock.py` | Security policy: browsers run only the scripts in these files |
| `src/templates/`, `src/static/` | Page layout, styles and scripts |
| `heat-pump-estimator/` | Industrial heat pump COP & payback estimator, a separate tool |
