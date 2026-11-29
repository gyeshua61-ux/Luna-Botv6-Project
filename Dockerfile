FROM node:20-bookworm-slim
RUN apt-get update && apt-get install -y ffmpeg imagemagick webp git && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
RUN npm install --legacy-peer-deps && npm install qrcode-terminal
COPY . .
EXPOSE 5000
CMD ["sh", "-c", "printf '2\\n' | node index.js --server"]






