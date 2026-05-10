export async function simulateGateway(): Promise<boolean> {

  const randomDelay = Math.floor(Math.random() * 3000);

  await new Promise(resolve => setTimeout(resolve, randomDelay));

  const outcome = Math.random();

  // timeout simulation
  if (outcome < 0.2) {
    throw new Error("Gateway timeout");
  }

  // failure simulation
  if (outcome < 0.5) {
    return false;
  }

  return true;
}
