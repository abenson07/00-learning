import { respondToQuestion } from "@/lib/reader/respond";

export const POST = (request: Request) => respondToQuestion(request, "chat");
