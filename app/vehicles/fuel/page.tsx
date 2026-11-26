'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { Calendar, CreditCard, Gauge, Clock, Droplets, Store, Check, Fuel, Wallet } from "lucide-react";
import { format } from 'date-fns';
import { PageWrapper } from "@/components/PageWrapper";
import { SaveButton } from "@/components/ui/SaveButton";
import { SubNav } from "@/components/SubNav";
import { VEHICLE_TABS } from "@/lib/navigation";
import { Card, CardContent} from '@/components/ui/card';
import { financeService } from "@/lib/services/finance";
import {
          } from "@/components/ui/select";
import { toast } from 'sonner';

interface Vehicle {
  id: string;
  vehicle_name: string;
  registration_number: string;
  initial_odometer: number;
}

function VehicleFuelServiceContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const selectedVehicle = searchParams.get("vehicle") || '';

  const setSelectedVehicle = (id: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (id) {
      params.set("vehicle", id);
    } else {
      params.delete("vehicle");
    }
    router.push(`${pathname}?${params.toString()}`);
  };

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('Log Fuel');

  // Cross-module Finance auto-post states (optional, default false)
  const [accounts, setAccounts] = useState<string[]>([]);
  const [recordFuelExpense, setRecordFuelExpense] = useState(false);
  const [fuelAccount, setFuelAccount] = useState("");
  const [recordServiceExpense, setRecordServiceExpense] = useState(false);
  const [serviceAccount, setServiceAccount] = useState("");

  const [fuelData, setFuelData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    time: format(new Date(), 'HH:mm'),
    odometer: '',
    liters: '',
    amount: '',
    station: '',
    full_tank: true,
  });

  const [serviceData, setServiceData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    odometer: '',
    amount: '',
    service_center: '',
    details: '',
    next_service_date: '',
  });
  
  const [mileageData, setMileageData] = useState({
    date: format(new Date(), 'yyyy-MM-dd'),
    odometer: '',
    notes: ''
  });

  async function fetchVehicles() {
    setLoading(true);
    try {
      const [vehRes, accRes] = await Promise.all([
        supabase.from('vehicle_config').select('id, vehicle_name, registration_number, initial_odometer').order('vehicle_name'),
        supabase.from('liquidity').select('account_name').order('account_name')
      ]);
      if (vehRes.error) throw vehRes.error;
      setVehicles(vehRes.data || []);
      if (vehRes.data && vehRes.data.length > 0) {
        if (!searchParams.get("vehicle")) {
          setSelectedVehicle(vehRes.data[0].id);
        }
      }
      if (accRes.data && accRes.data.length > 0) {
        const accList = accRes.data.map(a => a.account_name);
        setAccounts(accList);
        setFuelAccount(accList[0]);
        setServiceAccount(accList[0]);
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to load vehicles');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchVehicles();
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const handleFuelSave = async () => {
    if (!selectedVehicle || !fuelData.odometer || !fuelData.liters || !fuelData.amount) {
      toast.error('Please fill all mandatory fuel fields');
      return;
    }
    setSaving(true);
    try {
      // 1. Get previous log and total history for calculations
      const [{ data: lastLog }, { data: lastFT }] = await Promise.all([
        supabase
          .from('vehicle_fuel_logs')
          .select('odometer, full_tank')
          .eq('vehicle_id', selectedVehicle)
          .order('odometer', { ascending: false })
          .limit(1),
        supabase
          .from('vehicle_fuel_logs')
          .select('odometer')
          .eq('vehicle_id', selectedVehicle)
          .eq('full_tank', true)
          .order('odometer', { ascending: false })
          .limit(1)
      ]);
      const ftOdo = lastFT && lastFT.length > 0 ? lastFT[0].odometer : 0;
      const { data: allFuelLogs } = await supabase
          .from('vehicle_fuel_logs')
          .select('odometer, liters, full_tank')
          .eq('vehicle_id', selectedVehicle)
          .gte('odometer', ftOdo)
          .order('odometer', { ascending: false });

      const vehicle = vehicles.find(v => v.id === selectedVehicle);
      const initialOdo = vehicle?.initial_odometer || 0;
      const currentOdo = parseFloat(fuelData.odometer);
      const currentLiters = parseFloat(fuelData.liters);

      // A. Reserve Mileage (Trip-to-Trip)
      const prevOdo = lastLog && lastLog.length > 0 ? lastLog[0].odometer : initialOdo;
      if (currentOdo < prevOdo && prevOdo !== 0) {
        toast.error("Odometer reading cannot be lower than previous reading (" + prevOdo + ")");
        setSaving(false);
        return;
      }
      const tripDistance = currentOdo - prevOdo;
      const reserveMileage = (tripDistance > 0 && currentLiters > 0) ? (tripDistance / currentLiters).toFixed(2) : 0;

      // B. Full Tank Mileage (Tank-to-Tank Cycle)
      let ftMileage = null;
      if (fuelData.full_tank) {
        const lastFT = allFuelLogs?.find(l => l.full_tank === true);
        if (lastFT) {
          const ftDistance = currentOdo - lastFT.odometer;
          // Sum liters since last full tank
          const intermediateLogs = allFuelLogs?.filter(l => l.odometer > lastFT.odometer) || [];
          const totalLitersInCycle = intermediateLogs.reduce((sum, l) => sum + (l.liters || 0), 0) + currentLiters;
          ftMileage = (ftDistance > 0 && totalLitersInCycle > 0) ? (ftDistance / totalLitersInCycle).toFixed(2) : 0;
        } else {
          // If this is the first full tank, use initial odo
          const ftDistance = currentOdo - initialOdo;
          const totalLitersInCycle = (allFuelLogs?.filter(l => l.odometer > initialOdo).reduce((sum, l) => sum + (l.liters || 0), 0) || 0) + currentLiters;
          ftMileage = (ftDistance > 0 && totalLitersInCycle > 0) ? (ftDistance / totalLitersInCycle).toFixed(2) : 0;
        }
      }

      // Cross-module optional Finance auto-post
      let linkedExpenseId: number | null = null;
      if (recordFuelExpense && parseFloat(fuelData.amount) > 0 && fuelAccount) {
        const currentVeh = vehicles.find(v => v.id === selectedVehicle);
        linkedExpenseId = await financeService.createLinkedExpense({
          date: fuelData.date,
          time: fuelData.time,
          amount: parseFloat(fuelData.amount),
          account: fuelAccount,
          category: "Vehicles",
          subcategory: "Fuel",
          particular: `Fuel: ${currentVeh?.vehicle_name || 'Vehicle'}`,
          vendor: fuelData.station || "",
          notes: `${fuelData.liters}L @ ${fuelData.station || 'Fuel Station'}${fuelData.full_tank ? ' (Full Tank)' : ''}`,
          tags: ["vehicle", "fuel"]
        });
      }

      const { error } = await supabase.from('vehicle_fuel_logs').insert([{
        vehicle_id: selectedVehicle,
        ...fuelData,
        odometer: currentOdo,
        liters: currentLiters,
        amount: parseFloat(fuelData.amount),
        mileage: parseFloat(String(reserveMileage)),
        full_tank_mileage: ftMileage ? parseFloat(String(ftMileage)) : null,
        expense_id: linkedExpenseId
      }]);

      if (error) throw error;
      toast.success(
        linkedExpenseId 
          ? `Fuel log saved & ₹${fuelData.amount} expense posted to Finance (${fuelAccount})!` 
          : 'Fuel log saved successfully!'
      );
      setFuelData({ ...fuelData, odometer: '', liters: '', amount: '', station: '', time: format(new Date(), 'HH:mm') });
    } catch (err: any) {
      toast.error(err.message || 'Failed to save fuel log');
    } finally {
      setSaving(false);
    }
  };

  const handleServiceSave = async () => {
    if (!selectedVehicle || !serviceData.odometer || !serviceData.amount) {
      toast.error('Please fill odometer and amount');
      return;
    }
    setSaving(true);
    try {
      // Cross-module optional Finance auto-post
      let linkedServiceExpId: number | null = null;
      if (recordServiceExpense && parseFloat(serviceData.amount) > 0 && serviceAccount) {
        const currentVeh = vehicles.find(v => v.id === selectedVehicle);
        linkedServiceExpId = await financeService.createLinkedExpense({
          date: serviceData.date,
          amount: parseFloat(serviceData.amount),
          account: serviceAccount,
          category: "Vehicles",
          subcategory: "Service",
          particular: `Service: ${currentVeh?.vehicle_name || 'Vehicle'}`,
          vendor: serviceData.service_center || "",
          notes: serviceData.details || `Service at ${serviceData.service_center || 'Service Center'}`,
          tags: ["vehicle", "service"]
        });
      }

      const { error } = await supabase.from('vehicle_service_logs').insert([{
        vehicle_id: selectedVehicle,
        ...serviceData,
        odometer: parseFloat(serviceData.odometer),
        amount: parseFloat(serviceData.amount),
        expense_id: linkedServiceExpId
      }]);

      if (error) throw error;

      // Update vehicle master with next service date
      if (serviceData.next_service_date) {
        await supabase.from('vehicle_config').update({ next_service_date: serviceData.next_service_date }).eq('id', selectedVehicle);
      }

      toast.success(
        linkedServiceExpId 
          ? `Service log saved & ₹${serviceData.amount} expense posted to Finance (${serviceAccount})!` 
          : 'Service log saved successfully!'
      );
      setServiceData({ ...serviceData, odometer: '', amount: '', service_center: '', details: '', next_service_date: '' });
    } catch (err: any) {
      toast.error(err.message || 'Failed to save service log');
    } finally {
      setSaving(false);
    }
  };

  const handleMileageSave = async () => {
    if (!selectedVehicle || !mileageData.odometer) {
      toast.error('Please enter odometer reading');
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.from('vehicle_mileage_logs').insert([{
        vehicle_id: selectedVehicle,
        ...mileageData,
        odometer: parseFloat(mileageData.odometer)
      }]);
      if (error) throw error;
      toast.success('Mileage log saved successfully!');
      setMileageData({ ...mileageData, odometer: '', notes: '' });
    } catch (err: any) {
      toast.error(err.message || 'Failed to save mileage log');
    } finally {
      setSaving(false);
    }
  };

  return (
    <PageWrapper
      title="Fuel"
      reportHref="/reports/vehicles"
      sectionTabs={VEHICLE_TABS}
      activePath="/vehicles/fuel"
    >


        
        <div className="mt-6 w-full">
        {/* Vehicle Selection */}
        
        {/* Vehicle Switcher */}
        {loading ? (
          <div className="w-full max-w-sm mx-auto h-9 bg-muted/60 animate-pulse rounded-lg mb-6" />
        ) : (
          <div className="mb-6 w-full flex justify-center">
            <SubNav
              items={vehicles.map(v => v.vehicle_name)}
              activeItem={vehicles.find(v => v.id === selectedVehicle)?.vehicle_name || ""}
              onChange={(name) => {
                const matched = vehicles.find(v => v.vehicle_name === name);
                if (matched) setSelectedVehicle(matched.id);
              }}
            />
          </div>
        )}


        <div className="w-full space-y-6">
          
             <Card className="rounded-md border border-white/20 shadow-zenith overflow-hidden bg-card">

                 <CardContent className="p-8 space-y-6">
                     <div className="grid grid-cols-2 gap-7">
                        <div className="space-y-2">
                           <label className="text-sm font-black text-muted-foreground/60 flex items-center gap-1.5 leading-none">
                              <Calendar className="w-4 h-4 shrink-0" /> Date
                           </label>
                           <input 
                              type="date" 
                              value={fuelData.date} 
                              onChange={e => setFuelData(p =>({...p, date: e.target.value}))} 
                              className="w-full h-11 min-h-[44px] bg-muted border-none rounded-md px-4 text-sm font-bold text-foreground focus:ring-2 focus:ring-accent/20 shadow-inner appearance-none" 
                           />
                        </div>
                        <div className="space-y-2">
                           <label className="text-sm font-black text-muted-foreground/60 flex items-center gap-1.5 leading-none">
                              <Clock className="w-4 h-4 shrink-0" /> Time
                           </label>
                           <input 
                              type="time" 
                              value={fuelData.time} 
                              onChange={e => setFuelData(p =>({...p, time: e.target.value}))} 
                              className="w-full h-11 min-h-[44px] bg-muted border-none rounded-md px-4 text-sm font-bold text-foreground focus:ring-2 focus:ring-accent/20 shadow-inner appearance-none" 
                           />
                        </div>
                     </div>
  
                     <div className="grid grid-cols-2 gap-7">
                        <div className="space-y-2">
                           <label className="text-sm font-black text-muted-foreground/60 flex items-center gap-1.5 leading-none">
                              <Gauge className="w-4 h-4 shrink-0" /> Odometer
                           </label>
                           <input 
                              type="number" 
                              inputMode="numeric" 
                              pattern="[0-9]*" 
                              placeholder="Readings" 
                              value={fuelData.odometer} 
                              onChange={e => setFuelData(p =>({...p, odometer: e.target.value}))} 
                              className="w-full h-11 min-h-[44px] bg-muted border-none rounded-md px-4 text-sm font-bold text-foreground focus:ring-2 focus:ring-accent/20 shadow-inner appearance-none" 
                           />
                        </div>
                        <div className="space-y-2">
                           <label className="text-sm font-black text-muted-foreground/60 flex items-center gap-1.5 leading-none">
                              <Store className="w-4 h-4 shrink-0" /> Fuel Station
                           </label>
                           <input 
                              type="text"
                              placeholder="HP, Shell, Indian Oil..." 
                              value={fuelData.station} 
                              onChange={e => setFuelData(p =>({...p, station: e.target.value}))} 
                              className="w-full h-11 min-h-[44px] bg-muted border-none rounded-md px-4 text-sm font-bold text-foreground focus:ring-2 focus:ring-accent/20 shadow-inner appearance-none" 
                           />
                        </div>
                     </div>

                     <div className="grid grid-cols-2 gap-7">
                        <div className="space-y-2">
                           <label className="text-sm font-black text-muted-foreground/60 flex items-center gap-1.5 leading-none">
                              <Droplets className="w-4 h-4 shrink-0" /> Liters
                           </label>
                           <input 
                              type="number" 
                              step="0.01" 
                              inputMode="decimal" 
                              placeholder="Qty" 
                              value={fuelData.liters} 
                              onChange={e => setFuelData(p =>({...p, liters: e.target.value}))} 
                              className="w-full h-11 min-h-[44px] bg-muted border-none rounded-md px-4 text-sm font-bold text-foreground focus:ring-2 focus:ring-accent/20 shadow-inner appearance-none" 
                           />
                        </div>
                        <div className="space-y-2">
                           <label className="text-sm font-black text-muted-foreground/60 flex items-center gap-1.5 leading-none">
                              <CreditCard className="w-4 h-4 shrink-0" /> Total Paid
                           </label>
                           <input 
                              type="number" 
                              step="0.01" 
                              inputMode="decimal" 
                              placeholder="Amt" 
                              value={fuelData.amount} 
                              onChange={e => setFuelData(p =>({...p, amount: e.target.value}))} 
                              className="w-full h-11 min-h-[44px] bg-muted border-none rounded-md px-4 text-sm font-bold text-foreground focus:ring-2 focus:ring-accent/20 shadow-inner appearance-none" 
                           />
                        </div>
                      </div>

                      <div className="pt-1">
                         <div 
                            onClick={() => setFuelData(p => ({ ...p, full_tank: !p.full_tank }))}
                            className={`flex items-center justify-between p-4 rounded-md border cursor-pointer select-none transition-all ${
                               fuelData.full_tank 
                                  ? "bg-emerald-500/10 border-emerald-500/30 text-foreground" 
                                  : "bg-muted/40 border-border/60 text-muted-foreground"
                            }`}
                         >
                            <div className="flex items-center gap-3">
                               <div className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
                                  fuelData.full_tank ? "bg-emerald-600 text-white" : "border-2 border-muted-foreground/40 bg-transparent"
                               }`}>
                                  {fuelData.full_tank && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                               </div>
                               <div>
                                  <div className="flex items-center gap-1.5">
                                     <Fuel className="w-4 h-4 text-emerald-500" />
                                     <span className="font-bold text-sm text-foreground">Tank Filled to Full</span>
                                  </div>
                                  <span className="text-xs text-muted-foreground block mt-0.5">Required for tank-to-tank mileage calculation</span>
                               </div>
                            </div>
                            <span className={`text-[10px] font-black tracking-wider uppercase px-2.5 py-1 rounded-full ${
                               fuelData.full_tank ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400" : "bg-muted text-muted-foreground"
                            }`}>
                               {fuelData.full_tank ? "Full Tank" : "Partial Fill"}
                            </span>
                         </div>
                      </div>

                      {/* Optional Finance Auto-Post Toggle */}
                      <div className="pt-2">
                         <div 
                            onClick={() => setRecordFuelExpense(!recordFuelExpense)}
                            className={`flex items-center justify-between p-3.5 rounded-md border cursor-pointer select-none transition-all ${
                               recordFuelExpense 
                                  ? "bg-primary/10 border-primary/30 text-foreground" 
                                  : "bg-muted/30 border-border/40 text-muted-foreground"
                            }`}
                         >
                            <div className="flex items-center gap-3">
                               <div className={`w-5 h-5 rounded flex items-center justify-center transition-colors ${
                                  recordFuelExpense ? "bg-primary text-primary-foreground" : "border-2 border-muted-foreground/40 bg-transparent"
                               }`}>
                                  {recordFuelExpense && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                               </div>
                               <div>
                                  <div className="flex items-center gap-1.5">
                                     <Wallet className="w-4 h-4 text-primary" />
                                     <span className="font-bold text-sm text-foreground">Paid by me (Record Expense in Finance)</span>
                                  </div>
                                  <div className="text-[11px] text-muted-foreground mt-0.5">
                                     {recordFuelExpense ? "Will deduct from selected account & log in Finance" : "Vehicle log only — will not touch Finance or accounts"}
                                  </div>
                               </div>
                            </div>
                         </div>

                         {recordFuelExpense && accounts.length > 0 && (
                            <div className="mt-2.5 px-1 flex items-center gap-2">
                               <span className="text-xs font-bold text-muted-foreground whitespace-nowrap">Payment Account:</span>
                               <select
                                  value={fuelAccount}
                                  onChange={e => setFuelAccount(e.target.value)}
                                  className="flex-1 h-9 bg-muted border border-border/40 rounded-md px-3 text-xs font-bold text-foreground outline-none"
                               >
                                  {accounts.map(acc => (
                                     <option key={acc} value={acc}>{acc}</option>
                                  ))}
                               </select>
                            </div>
                         )}
                      </div>

                      <div className="flex justify-center pt-8">
                      <SaveButton onClick={handleFuelSave} isSaving={saving} label="Save Fuel Log" className="w-full max-w-xs h-12 bg-emerald-600 text-white rounded-xl font-black text-sm shadow-xl shadow-emerald-900/20 flex items-center justify-center gap-2 transition-all active:scale-[0.98] disabled:bg-muted" />
                  </div>
                  </CardContent>
             </Card>

          

          
        </div>
      </div>
    </PageWrapper>
  );
}

export default function VehicleFuelServicePage() {
  return (
    <Suspense fallback={<div className="flex h-screen items-center justify-center font-black animate-pulse">LOADING FUEL LOG...</div>}>
      <VehicleFuelServiceContent />
    </Suspense>
  );
}

