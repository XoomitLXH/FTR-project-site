# FTR project page

Static project website for Failure Trajectory Refinement, with an interactive browser-side walkthrough and an overview of the STR benchmark.

## Live page

After GitHub Pages finishes its first deployment, the site will be available at <https://xoomitlxh.github.io/FTR-project-site/>.

## Local preview

```bash
python3 -m http.server 8765
```

Open <http://127.0.0.1:8765/>.

## Releases

- FTR source code is published as a GitHub Release asset.
- The STR images will be hosted separately. Add that URL to `index.html` when ready. The supplied benchmark references SUN RGB-D, KITTI, and ARKitScenes images, so this repository does not include those files.

The walkthrough is an illustrative browser animation. It does not run a segmentation or reasoning model. The original source folders supplied for preparation remain unchanged.
