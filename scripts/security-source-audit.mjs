// Inventory security-sensitive source-code sinks for manual review.
// Reports only path, line and rule; never prints code, secrets or user data.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import ts from "typescript";

const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8", maxBuffer: 10 * 1024 * 1024 })
  .split("\0").filter(path => /\.(?:[cm]?[jt]s|[jt]sx)$/.test(path) && !/^(?:tests|__tests__|node_modules)\//.test(path) && !path.endsWith(".d.ts"));
const findings = [];
const counts = {};
function record(source, node, rule) {
  const line = source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
  findings.push({ path: source.fileName, line, rule });
  counts[rule] = (counts[rule] ?? 0) + 1;
}
function nameOf(node) {
  if (ts.isPropertyAccessExpression(node)) return node.name.text;
  if (ts.isElementAccessExpression(node) && ts.isStringLiteral(node.argumentExpression)) return node.argumentExpression.text;
  if (ts.isIdentifier(node)) return node.text;
  return "";
}
for (const file of files) {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  function visit(node) {
    if (ts.isJsxAttribute(node) && node.name.getText(source) === "dangerouslySetInnerHTML") record(source, node, "html-render");
    if (ts.isPropertyAssignment(node) && ["dangerouslySetInnerHTML", "srcDoc"].includes(node.name.getText(source).replace(/['"]/g, ""))) record(source,node,"html-property");
    if (ts.isJsxAttribute(node) && node.name.getText(source) === "srcDoc") record(source,node,"iframe-srcdoc");
    if (ts.isBinaryExpression(node) && ["innerHTML","outerHTML"].includes(nameOf(node.left)) && node.operatorToken.kind >= ts.SyntaxKind.FirstAssignment && node.operatorToken.kind <= ts.SyntaxKind.LastAssignment) record(source,node,"dom-html-write");
    if (ts.isCallExpression(node) || ts.isTaggedTemplateExpression(node)) {
      const expr = ts.isCallExpression(node) ? node.expression : node.tag;
      const name = nameOf(expr);
      if (["$queryRawUnsafe","$executeRawUnsafe"].includes(name)) record(source,node,"unsafe-raw-sql");
      else if (["$queryRaw","$executeRaw"].includes(name)) record(source,node,"raw-sql-review");
      else if (name === "raw" && ts.isPropertyAccessExpression(expr) && expr.expression.getText(source) === "Prisma") record(source,node,"prisma-raw-review");
      else if (["insertAdjacentHTML","eval","Function"].includes(name)) record(source,node,"dynamic-code-or-html");
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
}
console.log("SECURITY SOURCE INVENTORY", JSON.stringify({files:files.length,counts}));
for (const finding of findings) console.log(JSON.stringify(finding));
if (files.length === 0) throw new Error("No tracked source files scanned");
// Review mode: a finding is a review candidate, not proof of vulnerability.
