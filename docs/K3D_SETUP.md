# k3d Local Development Setup

This project uses k3d for local Kubernetes development. k3d is a lightweight wrapper that runs k3s (Rancher Lab's minimal Kubernetes distribution) in Docker containers.

## Prerequisites

- Docker installed and running
- k3d installed (https://k3d.io)
- kubectl installed

## Quick Start

### 1. Create the development cluster

```bash
k3d cluster create learn-dev --api-port 6550 --servers 1 --agents 0
```

This creates a single-node cluster named `learn-dev`.

### 2. Verify the cluster is running

```bash
kubectl cluster-info
kubectl get nodes
```

You should see the cluster running at `https://0.0.0.0:6550` and one node in Ready state.

### 3. Run the application with Skaffold

```bash
npm run skaffold:basic
```

`skaffold:basic` wraps `skaffold dev` and is safe to start/stop repeatedly.
It pins the `k3d-learn-dev` context, creates/starts the cluster, clears stale
port-forwards from previous runs, and tears everything down on Ctrl-C.

Skaffold will:
- Build your Docker images
- Deploy them to the k3d cluster
- Set up port forwarding for services:
  - learn-api:        http://127.0.0.1:4051
  - api-test-helper:  http://127.0.0.1:4052
  - PostgreSQL:       127.0.0.1:5433
- Watch for file changes and automatically rebuild/redeploy

> The PostgreSQL local port is **5433** (not 5432) to avoid collision with other Postgres.

## Common k3d Commands

### Cluster Management

```bash
# List all clusters
k3d cluster list

# Stop the cluster (preserves state)
k3d cluster stop learn-dev

# Start the cluster
k3d cluster start learn-dev

# Recreate from scratch
k3d cluster delete learn-dev
k3d cluster create learn-dev --api-port 6550 --servers 1 --agents 0
```

### Viewing Cluster Resources

```bash
# Get all pods
kubectl get pods --all-namespaces

# Get services
kubectl get services

# Get deployments
kubectl get deployments

# View logs for a pod
kubectl logs <pod-name>

# Describe a pod (useful for debugging)
kubectl describe pod <pod-name>
```

## Troubleshooting

### Pods crash-loop with "Couldn't initialize inotify: Too many open files"

The dev containers use file watchers, and inotify instances are limited per-UID across all
containers on the host. On a machine with several k3d clusters the default
`fs.inotify.max_user_instances=128` is easily exhausted, which causes pods to crash and
skaffold to report a failed deploy. Raise it persistently:

```bash
echo 'fs.inotify.max_user_instances=1024' | sudo tee /etc/sysctl.d/99-inotify-instances.conf
sudo sysctl --system
```

`skaffold:basic` warns at startup if this limit is below the recommended value.

### Cluster won't start

```bash
# Check Docker is running
docker ps

# View k3d logs
k3d cluster list
docker logs k3d-learn-dev-server-0
```

### Context issues

If Skaffold can't connect to the cluster:

```bash
# Check current context
kubectl config current-context

# It should show: k3d-learn-dev

# If not, switch to it
kubectl config use-context k3d-learn-dev
```

## Production Deployment

This k3d setup is for local development only. For production, you'll deploy to a full k3s cluster. The containerized applications will work the same way - only the cluster infrastructure differs.
