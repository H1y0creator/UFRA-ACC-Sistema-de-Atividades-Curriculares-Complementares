FROM node:22-alpine

RUN apk add --no-cache poppler-utils
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY src ./src
COPY templates ./templates
EXPOSE 3000
CMD ["npm", "start"]
