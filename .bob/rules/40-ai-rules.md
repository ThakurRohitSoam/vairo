# AI Engineering Rules

AI is a core platform capability.

Do not implement AI as a generic chatbot layer.

AI functionality should integrate with actual product workflows.

## AI Architecture

Prefer:

Frontend
↓
FastAPI
↓
AI Orchestrator
↓
Job Queue
↓
Specialized Worker
↓
Model
↓
Object Storage
↓
Database
↓
Frontend

## Model Abstraction

Do not hard-code the entire application around one AI model.

Use an abstraction that allows different models for:

- text-to-image
- image-to-image
- inpainting
- outpainting
- upscaling
- background removal
- enhancement
- moderation
- image analysis

## AI Jobs

Long-running generation must use asynchronous jobs.

Track:

- job ID
- user
- task
- model
- parameters
- status
- progress where available
- input assets
- output assets
- error
- timestamps
- usage/cost metadata

## AI Results

AI-generated assets must become normal platform assets.

They should be usable by:

- editor
- saved designs
- product customization
- mockups
- orders

## AI Assistant

The AI assistant must interact with structured application state.

Example:

"Move the logo to the left chest."

should become a structured design operation rather than
uncontrolled natural-language manipulation.

## Safety

Validate:

- uploaded files
- prompts
- generated outputs
- file sizes
- file formats

Implement moderation boundaries before production deployment.

## Cost Awareness

Do not unnecessarily call expensive AI models.

Cache/reuse results where appropriate.

Track AI usage and cost.