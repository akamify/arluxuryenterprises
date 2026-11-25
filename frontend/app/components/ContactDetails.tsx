"use client";
import { useEffect, useState } from "react";
import { Mail, MapPin, Phone } from "lucide-react";
import { defaultPublicSettings, fetchPublicSettings } from "../utils/public-settings";
export default function ContactDetails() {
  const [settings, setSettings] = useState(defaultPublicSettings);
  useEffect(() => { let mounted = true; fetchPublicSettings().then(value => { if (mounted) setSettings(value); }).catch(() => undefined); return () => { mounted = false; }; }, []);
  const phone = settings.supportPhone.replace(/[^+\d]/g, "");
  return <div className="ar-contact-list">{phone && <a href={`tel:${phone}`}><Phone size={19} /><span>{settings.supportPhone}</span></a>}{settings.supportEmail && <a href={`mailto:${settings.supportEmail}`}><Mail size={19} /><span>{settings.supportEmail}</span></a>}{settings.address && <span className="ar-contact-location"><MapPin size={18} />{settings.address}</span>}</div>;
}
