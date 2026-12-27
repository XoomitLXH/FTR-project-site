# Failure-Guided Tool Refinement

[Project page](https://xoomitlxh.github.io/FTR-project-site/) · [Source code ZIP](https://github.com/XoomitLXH/FTR-project-site/releases/latest/download/ftr-anonymized.zip)

The interactive walkthrough applies an illustrative STR F2 ratio reversal to recorded Omni3D-Bench q13 measurements. The four scenes are ARKitScenes images from the paper. The case viewer uses the rounded results in the paper.

The website uses precomputed [SlimSAM](https://huggingface.co/Xenova/slimsam-77-uniform) masks for q13 and [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small) maps for all four scenes. The depth probe samples relative inverse depth normalized per image, with nearer points taking higher values. The metric values used in the calculation come from the recorded trace. No model runs in the browser.

The tables in experiments.js use the paper’s reported values for each STR fault, the ablations and the Omni3D-Bench evaluations. Aggregate values retain the published precision.

To preview the public files locally, run the following commands in the repository.

```sh
mkdir -p /tmp/ftr-preview
cp -R index.html script.js experiments.js style.css assets /tmp/ftr-preview/
python3 -m http.server 8765 --bind 127.0.0.1 --directory /tmp/ftr-preview
```

Open <http://127.0.0.1:8765/>. GitHub Pages deploys the main branch automatically.

STR is hosted separately. When the external link is available, replace the span with id `dataset` in index.html with a link. Keep the dataset and release archives outside the public site.
