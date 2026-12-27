# Failure-Guided Tool Refinement

[Project page](https://xoomitlxh.github.io/FTR-project-site/) · [Source code ZIP](https://github.com/XoomitLXH/FTR-project-site/releases/latest/download/ftr-anonymized.zip)

The page replays recorded Omni3D-Bench measurements and illustrates an STR F2 ratio reversal on q13. The colored silhouettes are explanatory overlays. No model runs in the browser. The four scene previews come from the paper’s Omni3D-Bench figure and show ARKitScenes imagery. Values in the case viewer follow the paper’s rounded results.

To preview the public files locally, run the following commands in the repository.

```sh
mkdir -p /tmp/ftr-preview
cp -R index.html script.js style.css assets /tmp/ftr-preview/
python3 -m http.server 8765 --bind 127.0.0.1 --directory /tmp/ftr-preview
```

Open <http://127.0.0.1:8765/>. GitHub Pages deploys the main branch automatically.

STR is hosted separately. When the external link is available, replace the span with id `dataset` in index.html with a link. Keep the dataset and release archives outside the public site.
