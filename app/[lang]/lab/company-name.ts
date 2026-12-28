export function companyName(company: string, he: boolean) {
  return company === "Workbook (החוברת)" ? he ? "החוברת" : "Workbook" : company;
}
