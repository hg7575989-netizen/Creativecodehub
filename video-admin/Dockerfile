FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --chown=node:node catalog.mjs transcode.mjs storage.mjs server.mjs admin.html admin.css admin.js ./
USER node
ENV NODE_ENV=production
EXPOSE 10000
CMD ["node","server.mjs"]
