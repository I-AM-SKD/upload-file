FROM node:22-alpine

WORKDIR /app

COPY app/package*.json ./
RUN npm ci --omit=dev

COPY app/server.js ./
COPY app/public ./public

ENV PORT=3000
ENV UPLOAD_DIR=/app/uploads

RUN mkdir -p /app/uploads

EXPOSE 3000

CMD ["npm", "start"]