const actionLabels: Record<string, string> = {
  "فتح الطلب": "Open order",
  "فتح طلب الدعم": "Open support request",
  "فتح الفاتورة": "Open invoice",
  "عرض الاشتراك": "View subscription",
};

export function privateSupportRequestHref(href?: string) {
  const match = href?.match(/^\/dashboard\/support\?ticket=([A-Za-z0-9_-]{1,128})$/);
  return match ? `/en/support/requests/${match[1]}` : null;
}

export function englishNotificationAction(action: { href: string; label: string }) {
  return {
    href: privateSupportRequestHref(action.href) ?? action.href,
    label: actionLabels[action.label] ?? action.label,
  };
}
