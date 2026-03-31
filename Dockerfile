FROM node:22-slim

ARG NEXT_PUBLIC_BASEURL
ARG NEXT_PUBLIC_IDENTITY
ARG NEXT_PUBLIC_IMAGEURL

WORKDIR /app

COPY package*.json ./
COPY .npmrc .npmrc

RUN npm install --legacy-peer-deps

COPY . .

RUN npm run build

EXPOSE 3001

CMD ["npm", "start"]
