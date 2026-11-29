FROM node:20-bookworm-slim
RUN apt-get update && apt-get install -y ffmpeg imagemagick webp git && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
RUN npm install --legacy-peer-deps && npm install qrcode-terminal
COPY . .
EXPOSE 5000
CMD CMD ["sh", "-c", "(sleep 4; echo 2; sleep 2; echo 584262248675; tail -f /dev/null) | node index.js --server"]







