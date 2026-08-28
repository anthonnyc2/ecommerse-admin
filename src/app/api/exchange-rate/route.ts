import { NextRequest, NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { GetExchangeRate } from "@/core/use-cases/GetExchangeRate";
import { OpenExchangeRateProvider } from "@/infrastructure/exchange-rate/OpenExchangeRateProvider";
import { ForeignCurrency } from "@/core/domain/repositories/IExchangeRateProvider";

const SUPPORTED_CURRENCIES: ForeignCurrency[] = ["USD", "EUR"];

function isForeignCurrency(value: string | null): value is ForeignCurrency {
  return SUPPORTED_CURRENCIES.includes(value as ForeignCurrency);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");

  if (!isForeignCurrency(from)) {
    return NextResponse.json(
      { error: "Parámetro 'from' inválido. Debe ser USD o EUR." },
      { status: 400 },
    );
  }

  try {
    const provider = new OpenExchangeRateProvider();
    const useCase = new GetExchangeRate(provider);
    const rate = await useCase.execute(from);

    return NextResponse.json({ rate });
  } catch (error: unknown) {
    Sentry.captureException(error);
    const err = error as Error;
    return NextResponse.json({ error: err.message }, { status: 502 });
  }
}
