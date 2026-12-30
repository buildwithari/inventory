export function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning, sunshine";
  if (hour >= 12 && hour < 17) return "Good afternoon, dear";
  if (hour >= 17 && hour < 22) return "Good evening, love";
  return "Midnight snack, darling?";
}
