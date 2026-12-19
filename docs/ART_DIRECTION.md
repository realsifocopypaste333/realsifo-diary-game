# Mandatory 3D Art Direction — No Low-Poly

> **HARD RULE: LOW-POLY IS STRICTLY PROHIBITED.**

This is a permanent, project-wide art-direction requirement for IDOL PINGUIN. It applies to every branch, scene, build, asset pack, prototype intended for review, and final release. Do not add, commission, download, generate, retain as an approved asset, or substitute low-poly art anywhere in the game.

## Prohibited

- Low-poly / low-detail character models, creatures, buildings, environments, foliage, furniture, vehicles, and props.
- Deliberately faceted, blocky, angular, or visibly under-resolved geometry used as an aesthetic.
- Box-built campuses, buildings, characters, or major scene elements used as substitutes for proper authored models.
- Low-resolution or visibly stretched textures, crude flat materials, and obvious placeholder geometry presented as finished content.
- Polygon reduction, decimation, or optimization that visibly damages silhouettes, curves, facial features, clothing, architecture, or fine details.
- A low-poly asset used as a temporary fallback in a user-facing build without clearly identifying it as an unfinished placeholder and keeping it out of release candidates.

## Required visual quality

Use detailed, polished, production-quality 3D assets with intentional topology, clean and convincing silhouettes, carefully shaped forms, appropriate surface detail, and coherent materials. Characters must have well-resolved faces, hair, clothing, hands, and accessories. Environments must have recognizable architectural forms and sufficiently detailed structures, ground surfaces, vegetation, furniture, and props.

A stylized anime look is welcome. Cel/toon shading, ink outlines, expressive proportions, and stylized colors are allowed, but **anime stylization must never be used to justify low-poly geometry**. High-quality stylized 3D is the target—not low-poly.

## Asset selection and optimization

1. Inspect a model at normal gameplay camera distance and close-up before approving it. Check silhouettes, curves, faces, hands, clothing, building edges, and repeated props.
2. Reject any asset that reads as low-poly or visibly simplistic, even if its file is licensed, large, or technically valid.
3. Prefer high-detail source models. Optimize draw calls, textures, LODs, and rendering cost without making the visible result look low-poly.
4. Never silently replace a required detailed asset with cubes, primitives, or a low-poly download when acquisition fails. Report the missing asset and keep the scene clearly marked as incomplete until a suitable replacement is available.
5. Record provenance and license separately; a permissive license does not waive this visual-quality requirement.

## Existing prototype content

Older procedural meshes, primitive-built scenes, and other assets created before this rule are prototype material only. Their presence in an existing branch or README is not approval for final production. Review and replace or rebuild any content that fails this standard before calling the game production-ready or releasing it as final art.

## Acceptance gate

A scene passes only when every visible character and environment asset meets the detailed-art requirement at both normal gameplay framing and relevant close-up views. If an asset looks low-poly, it fails—regardless of triangle count, rendering engine, shader, source, or license.

This rule is mandatory and takes precedence over older art descriptions or convenience-based asset choices.
