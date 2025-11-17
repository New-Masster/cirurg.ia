FROM mcr.microsoft.com/devcontainers/python:0-3.11

# Install Node.js (18.x) and common tools
ARG DEBIAN_FRONTEND=noninteractive
RUN apt-get update \
    && apt-get install -y curl ca-certificates gnupg2 lsb-release build-essential \
    && curl -fsSL https://deb.nodesource.com/setup_18.x | bash - \
    && apt-get install -y nodejs \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /workspace

# Ensure pip cache dir exists and is writable
RUN mkdir -p /workspace/.cache/pip && chown vscode:vscode /workspace/.cache/pip

USER vscode
