# Use the official Bun image
FROM oven/bun:1

WORKDIR /app

# Copy package files and install dependencies
COPY package.json bun.lockb ./
RUN bun install --frozen-lockfile

# Copy the rest of the application
COPY . .

# Run the cron job directly
# Using bun to run the typescript file directly.
CMD ["bun", "run", "src/index.ts"]
