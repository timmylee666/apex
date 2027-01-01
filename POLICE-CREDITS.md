# Police pursuit vehicles

Both models by [David_Holiday](https://sketchfab.com/David_Holiday), licensed under [Creative Commons Attribution 4.0](https://creativecommons.org/licenses/by/4.0/).

- [Dodge Charger 2012 – Police](https://sketchfab.com/3d-models/dodge-charger-2012-police-beb4cd1a2fb34bc981496763bf5a21ca) · [Objaverse GLB](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-006/beb4cd1a2fb34bc981496763bf5a21ca.glb)
- [Subaru Impreza UK – Police](https://sketchfab.com/3d-models/subaru-impreza-uk-police-64bd3068fda84d99bac2762df5b234d5) · [Objaverse GLB](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-025/64bd3068fda84d99bac2762df5b234d5.glb)

Adaptations include aligning and scaling the mesh, removing duplicate surfaces, separating wheels, packing buffers, revising materials and markings, and adding animated lighting. No endorsement implied.

For a rebuild, save the GLBs under car-sources/grid/police as 006.glb and 025.glb respectively and run python build-police.py with NumPy available.

## Police air support
[EC 135](https://sketchfab.com/3d-models/ec-135-ec30f802c6ac43a8843948fbadb674d2) by [GRIP420](https://sketchfab.com/GRIP420), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
[Objaverse GLB](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-111/ec30f802c6ac43a8843948fbadb674d2.glb) saved as `car-sources/grid/police/heli111.glb`. Run `python build-heli.py` to pack geometry and exterior maps. Adaptations include scaling, quantization, police materials, animated rotors, strobes and searchlight.
