# Her Ride in a container. Works on Railway, Fly, Render, or anywhere Docker runs.
# The server reads PORT from the environment, so the host can set it.
FROM node:22-slim

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .
RUN npm run build

ENV NODE_ENV=production
ENV PORT=4000
EXPOSE 4000

CMD ["node", "--disable-warning=ExperimentalWarning", "server/index.js"]
