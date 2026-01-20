# Pulumi State Directory

This directory stores Pulumi state files for local development and demo purposes.

## Structure

```
data/
└── pulumi-state/
    └── {userId}/
        └── {projectName}/
            ├── .pulumi/
            │   └── stacks/
            │       └── dev.json
            ├── Pulumi.yaml
            └── Pulumi.dev.yaml
```

## How It Works

- **User Isolation**: Each user's infrastructure state is stored in a separate directory using their userId
- **Project Organization**: Each infrastructure request gets its own project directory
- **Persistent State**: State files are kept between operations, allowing Pulumi to track deployed resources
- **Local Only**: This directory is gitignored and only exists locally for demo purposes

## Production Considerations

For production deployments, consider using:
- **Pulumi Cloud**: Hosted state management with team collaboration
- **S3 Backend**: Store state in user's AWS account
- **Convex Storage**: Store state blobs in Convex database

## Cleanup

To reset all infrastructure state:
```bash
rm -rf data/pulumi-state/
```

Note: This does NOT destroy the actual AWS resources, only the local state files. You would need to manually delete AWS resources via the AWS Console or CLI.

