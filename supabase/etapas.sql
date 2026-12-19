-- Etapas de producción encadenadas: lo que cierra una etapa es el stock de la siguiente.
-- Corré este archivo en el SQL Editor de Supabase DESPUÉS de schema.sql. No borra datos y se puede
-- volver a correr. Si volvés a correr schema.sql (que sí borra todo), corré este de nuevo.
--
-- Fórmula: `factor` es la cantidad de insumo por unidad producida. Comprimido de 500 mg = 0.0005 KGR;
-- frasco por 120 = 120 UNID. Los insumos tipo "S" (semielaborados) salen del cierre de otra orden.

begin;

alter table producto_master add column if not exists etapa text default '';
-- Único depósito en el que se puede cerrar el producto (vacío = cualquiera). Para cambiar uno:
--   update producto_master set deposito = '39' where codigo = 'MES0900302';
alter table producto_master add column if not exists deposito text default '';
-- Copia del depósito del producto al momento de emitir la orden.
alter table orden_produccion add column if not exists depcierre text default '';

-- reservada = la orden descontó stock al emitirse. Las órdenes anteriores a este cambio quedan en
-- false y descuentan todo recién al cerrarse.
alter table orden_produccion add column if not exists reservada boolean not null default false;

alter table insumo_orden add column if not exists lote_id uuid references lote_insumo(id) on delete set null;
alter table insumo_orden add column if not exists tipo text default '';
alter table insumo_orden add column if not exists factor numeric default 0;

-- Número legible para los mensajes: sin ceros decimales de más.
create or replace function fmt_cant(n numeric) returns text language sql immutable as $$
  select trim_scale(round(n, 6))::text
$$;

-- ---------------------------------------------------------------------------------------------
-- Emitir: valida la fórmula contra el stock real de cada lote y lo reserva. Devuelve el N° de orden.
-- p_insumos: [{codigo, vto, lotes: [{id, cantidad}]}]
-- ---------------------------------------------------------------------------------------------
create or replace function emitir_orden(
  p_producto uuid, p_cantidad numeric, p_partida text, p_vencimiento text, p_fecha text, p_insumos jsonb
) returns integer language plpgsql set search_path = public as $$
declare
  prod producto_master;
  lote lote_insumo;
  ins jsonb;
  pedido jsonb;
  asig jsonb;
  nro integer;
  n_seq integer := 0;
  v_factor numeric;
  v_teorica numeric;
  v_total numeric;
  v_ajuste numeric;
  v_cant numeric;
  v_partida_semi text;
begin
  select * into prod from producto_master where id = p_producto;
  if not found then raise exception 'El producto no existe.'; end if;
  if p_cantidad is null or p_cantidad <= 0 then raise exception 'Ingrese una cantidad válida.'; end if;
  if prod.unidad = 'UNIDADES' and p_cantidad <> trunc(p_cantidad) then
    raise exception 'La cantidad debe ser un número entero de unidades.';
  end if;
  if coalesce(trim(p_partida), '') = '' then raise exception 'Ingrese la partida.'; end if;

  -- Serializa emisiones: numeración correlativa sin choques.
  perform pg_advisory_xact_lock(hashtext('emitir_orden'));
  select coalesce(max(orden), 23000) + 1 into nro from orden_produccion;

  insert into orden_produccion (orden, fecemi, ficha, undesc, cantidad, cantreal, mnaavto, partida, estado, codart, reservada, depcierre)
  values (nro, p_fecha, prod.nombre, prod.unidad, p_cantidad, 0, p_vencimiento, trim(p_partida), 'pendiente', prod.codigo, true,
          coalesce(prod.deposito, ''));

  for ins in select * from jsonb_array_elements(prod.insumos) loop
    pedido := null;
    select x into pedido from jsonb_array_elements(p_insumos) x where x->>'codigo' = ins->>'codigo' limit 1;
    v_factor := coalesce((ins->>'factor')::numeric, 0);
    v_teorica := round(p_cantidad * v_factor, 6);
    select coalesce(sum((a->>'cantidad')::numeric), 0) into v_total
      from jsonb_array_elements(coalesce(pedido->'lotes', '[]'::jsonb)) a;

    if v_total <= 0 then
      raise exception 'Falta asignar un lote con stock para "%".', ins->>'insumo';
    end if;
    -- El semielaborado no se puede bajar a mano para esquivar la fórmula.
    if ins->>'tipo' = 'S' and v_total < v_teorica - 0.00001 then
      raise exception 'No hay suficiente "%": la fórmula requiere % y se asignó %.',
        ins->>'insumo', fmt_cant(v_teorica), fmt_cant(v_total);
    end if;
    -- Ni subir: lo que se use de más se carga como adicional al cerrar.
    if ins->>'tipo' = 'S' and v_total > v_teorica + 0.00001 then
      raise exception 'La fórmula requiere % de "%" y se asignó %.',
        fmt_cant(v_teorica), ins->>'insumo', fmt_cant(v_total);
    end if;
    v_ajuste := round(v_total - v_teorica, 5);

    for asig in select * from jsonb_array_elements(pedido->'lotes') loop
      v_cant := (asig->>'cantidad')::numeric;
      if v_cant is null or v_cant <= 0 then raise exception 'Cantidad inválida para "%".', ins->>'insumo'; end if;

      select * into lote from lote_insumo where id = (asig->>'id')::uuid for update;
      if not found or lote.codigo <> ins->>'codigo' then
        raise exception 'El lote elegido para "%" ya no existe.', ins->>'insumo';
      end if;
      if lote.existencias < v_cant - 0.00001 then
        raise exception 'No hay suficiente "%" en la partida %: necesita %, hay % (faltan %).',
          lote.insumo, lote.partida, fmt_cant(v_cant), fmt_cant(lote.existencias), fmt_cant(v_cant - lote.existencias);
      end if;
      if ins->>'tipo' = 'S' then
        if v_partida_semi is null then
          v_partida_semi := lote.partida;
        elsif v_partida_semi <> lote.partida then
          raise exception 'Los semielaborados deben ser de la misma partida: "%" es % y se esperaba %.',
            lote.insumo, lote.partida, v_partida_semi;
        end if;
      end if;

      -- Emitir con un semielaborado del 39 equivale a que Control de Calidad lo aprobó: pasa al 24. El
      -- aviso del primer intento lo da la pantalla (problemaCalidad en src/lib/produccion.js).
      update lote_insumo set existencias = greatest(existencias - v_cant, 0),
        dp = case when ins->>'tipo' = 'S' and dp = '39' then '24' else dp end
        where id = lote.id
        returning * into lote;
      n_seq := n_seq + 1;
      insert into insumo_orden (orden, seq, codigo, insumo, analisis, partida, vto, teorica, ajuste, requerida,
                                um, disponible, stock, dp, lote_id, tipo, factor)
      values (nro, n_seq, ins->>'codigo', ins->>'insumo', lote.analisis, lote.partida,
              coalesce(nullif(pedido->>'vto', ''), lote.vto), v_cant - v_ajuste, v_ajuste, v_cant,
              coalesce(ins->>'um', 'UNID'), lote.existencias, lote.existencias, lote.dp, lote.id,
              coalesce(ins->>'tipo', ''), v_factor);
      v_ajuste := 0; -- el ajuste se imputa a la primera fila del insumo
    end loop;
  end loop;

  return nro;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Finalizar: aplica adicional/devuelta/descarte a los lotes e ingresa lo producido (cantidad REAL)
-- como un lote nuevo, que es lo que consume la etapa siguiente.
-- p_insumos: [{id, adicional, devuelta, descarte}]; un análisis agregado al cerrar (no estaba en la
-- orden) viene con lote_id en lugar de id. p_forzar = "Desactivar comprobación": solo saltea
-- el control de rendimiento, nunca el de stock.
-- ---------------------------------------------------------------------------------------------
create or replace function finalizar_orden(
  p_orden integer, p_cantreal numeric, p_deposito text, p_deposito_nombre text,
  p_fecha text, p_hora text, p_insumos jsonb, p_forzar boolean default false
) returns void language plpgsql set search_path = public as $$
declare
  o orden_produccion;
  i insumo_orden;
  aj jsonb;
  v_ad numeric;
  v_dev numeric;
  v_desc numeric;
  v_stock numeric;
  v_util numeric;
  prod producto_master;
  lote lote_insumo;
begin
  select * into o from orden_produccion where orden = p_orden for update;
  if not found then raise exception 'La orden N° % no existe.', p_orden; end if;
  if o.estado <> 'pendiente' then raise exception 'La orden N° % ya está %.', p_orden, o.estado; end if;
  if p_cantreal is null or p_cantreal <= 0 then raise exception 'Ingrese la cantidad real producida.'; end if;
  if o.undesc = 'UNIDADES' and p_cantreal <> trunc(p_cantreal) then
    raise exception 'La cantidad real debe ser un número entero de unidades.';
  end if;

  -- Orden anterior a las reservas: se completa con los datos del producto y toma ahora lo requerido.
  if not o.reservada and exists (select 1 from insumo_orden where orden = p_orden) then
    select * into prod from producto_master where nombre = o.ficha limit 1;
    if found then
      o.codart := prod.codigo;
      o.depcierre := prod.deposito;
    else
      o.codart := ''; -- sin producto no se sabe con qué código ingresarlo al stock
    end if;
    for i in select * from insumo_orden where orden = p_orden order by seq loop
      select id, existencias into i.lote_id, v_stock from lote_insumo
        where codigo = i.codigo and analisis = i.analisis order by created_at, id limit 1 for update;
      if not found then
        raise exception 'No hay un lote de "%" con el análisis %.', i.insumo, i.analisis;
      end if;
      if i.requerida > v_stock then
        raise exception 'No hay suficiente "%": la orden requiere % y hay %.', i.insumo, fmt_cant(i.requerida), fmt_cant(v_stock);
      end if;
      update lote_insumo set existencias = existencias - i.requerida where id = i.lote_id;
      update insumo_orden set lote_id = i.lote_id,
        tipo = coalesce((select x->>'tipo' from jsonb_array_elements(prod.insumos) x where x->>'codigo' = i.codigo limit 1), ''),
        factor = coalesce((select (x->>'factor')::numeric from jsonb_array_elements(prod.insumos) x where x->>'codigo' = i.codigo limit 1), 0)
        where id = i.id;
    end loop;
    o.reservada := true;
  end if;

  if coalesce(o.depcierre, '') <> '' and p_deposito is distinct from o.depcierre then
    raise exception 'La partida % de "%" no se guarda en el depósito %. Corresponde guardarla en el depósito %.',
      o.partida, o.ficha, p_deposito, o.depcierre;
  end if;

  -- Análisis agregados al cerrar: entran con requerida 0, todo lo que usan es adicional.
  for aj in select x from jsonb_array_elements(p_insumos) x where x->>'id' is null loop
    select * into lote from lote_insumo where id = (aj->>'lote_id')::uuid;
    if not found then raise exception 'El análisis agregado ya no existe.'; end if;
    select * into i from insumo_orden where orden = p_orden and codigo = lote.codigo order by seq desc limit 1;
    if not found then raise exception 'La orden no utiliza "%".', lote.insumo; end if;
    if exists (select 1 from insumo_orden where orden = p_orden and lote_id = lote.id) then
      raise exception 'El análisis % de "%" ya está en la orden.', lote.analisis, lote.insumo;
    end if;
    if i.tipo = 'S' and (lote.partida <> i.partida or lote.dp = '39') then
      raise exception 'El análisis % de "%" debe ser de la partida % y estar aprobado por Control de Calidad.',
        lote.analisis, lote.insumo, i.partida;
    end if;
    update insumo_orden set seq = seq + 1 where orden = p_orden and seq > i.seq;
    insert into insumo_orden (orden, seq, codigo, insumo, analisis, partida, vto, um, dp, lote_id, tipo, factor)
    values (p_orden, i.seq + 1, i.codigo, i.insumo, lote.analisis, lote.partida, lote.vto, i.um, lote.dp, lote.id, i.tipo, i.factor);
  end loop;

  for i in select * from insumo_orden where orden = p_orden order by seq loop
    aj := null;
    select x into aj from jsonb_array_elements(p_insumos) x
      where x->>'id' = i.id::text or (x->>'id' is null and x->>'lote_id' = i.lote_id::text);
    v_ad := coalesce((aj->>'adicional')::numeric, 0);
    v_dev := coalesce((aj->>'devuelta')::numeric, 0);
    v_desc := coalesce((aj->>'descarte')::numeric, 0);
    if v_ad < 0 or v_dev < 0 or v_desc < 0 then raise exception 'Cantidades negativas en "%".', i.insumo; end if;
    if v_dev > i.requerida + v_ad then raise exception 'La devolución de "%" supera la cantidad requerida.', i.insumo; end if;
    if v_desc > v_dev then raise exception 'Para descartar "%" primero debe devolverlo: descarte %, devuelta %.', i.insumo, fmt_cant(v_desc), fmt_cant(v_dev); end if;

    v_stock := i.stock;
    if o.reservada then
      select existencias into v_stock from lote_insumo where id = i.lote_id for update;
      if not found then
        if v_ad > 0 or v_dev > 0 then raise exception 'El lote de "%" fue eliminado: no se puede ajustar.', i.insumo; end if;
        v_stock := 0;
      end if;
    end if;
    if v_ad > v_stock then
      raise exception 'El adicional de "%" supera el stock disponible (%).', i.insumo, fmt_cant(v_stock);
    end if;
    v_stock := v_stock - v_ad + v_dev - v_desc;
    v_util := i.requerida + v_ad - v_dev;

    if o.reservada then
      update lote_insumo set existencias = v_stock where id = i.lote_id;
    end if;
    update insumo_orden set adicional = v_ad, devuelta = v_dev, descarte = v_desc,
      utilizada = v_util, stock = v_stock, disponible = v_stock where id = i.id;
  end loop;

  -- Rendimiento: se mira el total del semielaborado, que puede venir de más de un análisis.
  if o.reservada and not p_forzar then
    for i in select * from insumo_orden where orden = p_orden and tipo = 'S' and factor > 0 order by seq loop
      select sum(utilizada) into v_util from insumo_orden where orden = p_orden and codigo = i.codigo;
      if p_cantreal * i.factor > v_util + 0.00001 then
        raise exception 'No hay suficiente "%": para % necesita % y la orden utilizó %.',
          i.insumo, fmt_cant(p_cantreal), fmt_cant(p_cantreal * i.factor), fmt_cant(v_util);
      end if;
    end loop;
  end if;

  if o.reservada and coalesce(o.codart, '') <> '' then
    insert into lote_insumo (codigo, insumo, analisis, partida, vto, existencias, dp)
    values (o.codart, o.ficha, o.orden::text, o.partida, o.mnaavto, p_cantreal, p_deposito);
  end if;

  update orden_produccion set estado = 'finalizada', reservada = o.reservada, cantreal = p_cantreal, fcierre = p_fecha, hora = p_hora,
    depdest = p_deposito, deposito = p_deposito_nombre -- la desestiba se carga después, a mano
  where id = o.id;
end $$;

-- Anular una orden pendiente: devuelve a los lotes lo que se había reservado.
create or replace function anular_orden(p_orden integer) returns void
language plpgsql set search_path = public as $$
declare
  o orden_produccion;
begin
  select * into o from orden_produccion where orden = p_orden for update;
  if not found then raise exception 'La orden N° % no existe.', p_orden; end if;
  if o.estado <> 'pendiente' then raise exception 'La orden N° % ya está %.', p_orden, o.estado; end if;
  if o.reservada then
    update lote_insumo l set existencias = l.existencias + r.cant
      from (select lote_id, sum(requerida) as cant from insumo_orden where orden = p_orden group by lote_id) r
      where l.id = r.lote_id;
  end if;
  update orden_produccion set estado = 'anulada', observ = 'ANULADA' where id = o.id;
end $$;

grant execute on function fmt_cant(numeric) to anon, authenticated;
grant execute on function emitir_orden(uuid, numeric, text, text, text, jsonb) to anon, authenticated;
grant execute on function finalizar_orden(integer, numeric, text, text, text, text, jsonb, boolean) to anon, authenticated;
grant execute on function anular_orden(integer) to anon, authenticated;

-- ---------------------------------------------------------------------------------------------
-- Productos de schema.sql: el código del producto era el mismo que el de su semielaborado, así que lo
-- producido se confundiría con lo consumido. Se les da código propio y etapa.
-- ---------------------------------------------------------------------------------------------
update producto_master p set codigo = v.nuevo, etapa = v.etapa
from (values
  ('(Ivax) Ervemin 10 mg', 'MES0216420', 'MES0416420', 'BLISTEADO'),
  ('FRASCO/GRANEL IPALXANE 75 MG X 21', 'MES0111493', 'MES0411493', 'ENFRASCADO'),
  ('CAPSULAS/Granel Ledane 5 mg', 'MES0103601', 'MES0203601', 'ENCAPSULADO'),
  ('COMPRIMIDOS RECUBIERTOS/Problock 5 mg', 'MES0203003', 'MES0303003', 'RECUBRIMIENTO')
) as v(nombre, viejo, nuevo, etapa)
where p.nombre = v.nombre and p.codigo = v.viejo;

-- Correcciones a las fórmulas de schema.sql: los comprimidos de Ervemin y la pesada de Problock salen de
-- otra etapa (tipo S, no insumo común) y el PVC de Ervemin se mide en kilos.
update producto_master p set insumos = (
  select jsonb_agg(case x->>'codigo'
      when 'MEE0216430' then x || '{"tipo":"S"}'
      when 'MEP0101403' then x || '{"tipo":"S"}'
      when 'MEE0210001' then x || '{"um":"KGR"}'
      else x end order by n)
  from jsonb_array_elements(p.insumos) with ordinality t(x, n))
where p.codigo in ('MES0416420', 'MES0303003');

-- Órdenes pendientes anteriores a las reservas: se emitieron sin control, así que lo requerido se
-- recalcula con la fórmula (cantidad de la orden x factor).
update insumo_orden i set teorica = f.cant, requerida = f.cant, ajuste = 0, um = f.um
from (
  select o.orden, x->>'codigo' as codigo, x->>'um' as um, round(o.cantidad * (x->>'factor')::numeric, 6) as cant
  from orden_produccion o
  join producto_master p on p.nombre = o.ficha
  cross join jsonb_array_elements(p.insumos) x
  where o.estado = 'pendiente' and not o.reservada
) f
where i.orden = f.orden and i.codigo = f.codigo;

-- Terceros: el nombre empieza con el laboratorio entre paréntesis y en mayúsculas, p. ej. "(IVAX) ...".
-- Se corrige en productos, fórmulas, lotes y órdenes ya cargados.
do $$
declare
  c record;
begin
  for c in select * from (values ('(Terceros) ', '(PANALAB) '), ('(Ivax) ', '(IVAX) ')) as v(viejo, nuevo) loop
    update producto_master set nombre = replace(nombre, c.viejo, c.nuevo),
      insumos = replace(insumos::text, c.viejo, c.nuevo)::jsonb
      where nombre like '%' || c.viejo || '%' or insumos::text like '%' || c.viejo || '%';
    update lote_insumo set insumo = replace(insumo, c.viejo, c.nuevo) where insumo like '%' || c.viejo || '%';
    update orden_produccion set ficha = replace(ficha, c.viejo, c.nuevo) where ficha like '%' || c.viejo || '%';
    update insumo_orden set insumo = replace(insumo, c.viejo, c.nuevo) where insumo like '%' || c.viejo || '%';
  end loop;
end $$;

-- ---------------------------------------------------------------------------------------------
-- Productos ficticios para practicar el circuito completo.
--   PRACTIMOL: mezcla madre -> 75 mg (blíster nacional / exportación) y 100 mg (recubierto -> frasco x 120)
--   PRACTICAP: granulado -> cápsulas -> frasco x 30
--   TERCERIX (PANALAB): la OP de terceros ya incluye granulación + encapsulado -> blíster
-- ---------------------------------------------------------------------------------------------
insert into lote_insumo (codigo, insumo, analisis, partida, vto, existencias, dp)
select v.* from (values
  ('MPA0900001', 'PRACTIMOL (principio activo)', '9001', 'PA9001', '10/2029', 500.0, '24'),
  ('MPA0900002', 'PRACTICAP (principio activo)', '9002', 'PA9002', '10/2029', 500.0, '24'),
  ('MPA0900003', 'TERCERIX (principio activo)', '9003', 'PA9003', '10/2029', 200.0, '45'),
  ('MPE0900001', 'CELULOSA MICROCRISTALINA', '9011', 'CE9011', '08/2029', 2000.0, '24'),
  ('MPE0900002', 'ALMIDON DE MAIZ', '9012', 'AL9012', '08/2029', 1000.0, '24'),
  ('MPE0900003', 'ESTEARATO DE MAGNESIO', '9013', 'ES9013', '08/2029', 100.0, '24'),
  ('MPE0900004', 'HIPROMELOSA', '9014', 'HI9014', '09/2029', 200.0, '24'),
  ('MPE0900005', 'DIOXIDO DE TITANIO', '9015', 'DT9015', '09/2029', 100.0, '24'),
  ('MPE0900006', 'POLIETILENGLICOL 6000', '9016', 'PG9016', '09/2029', 100.0, '24'),
  ('MEM0900001', 'CAPSULAS DURAS N°1 BLANCO/AZUL', '9021', 'CD9021', '06/2029', 1000000.0, '24'),
  ('MEE0900001', 'PVC CRISTAL 250 µ', '9031', 'PV9031', '12/2029', 1000.0, '24'),
  ('MEE0900002', 'ALUMINIO PRACTIMOL 75 MG NACIONAL', '9032', 'AN9032', '12/2029', 200.0, '24'),
  ('MEE0900003', 'ALUMINIO PRACTIMOL 75 MG EXPORTACION', '9033', 'AE9033', '12/2029', 200.0, '24'),
  ('MEE0900004', 'ALUMINIO TERCERIX 50 MG', '9034', 'AT9034', '12/2029', 200.0, '45'),
  ('MEE0900005', 'FRASCO PEAD BLANCO 150 ML', '9041', 'FR9041', '12/2029', 20000.0, '24'),
  ('MEE0900006', 'TAPA C/PROOF CON ALUMINIO D 38MM', '9042', 'TA9042', '12/2029', 20000.0, '24'),
  ('MEE0900007', 'ETIQUETA PRACTIMOL 100 MG X 120', '9043', 'ET9043', '12/2029', 20000.0, '24'),
  ('MEE0900008', 'ETIQUETA PRACTICAP 200 MG X 30', '9044', 'ET9044', '12/2029', 20000.0, '24'),
  ('MEE0900009', 'ESTUCHE PRACTIMOL 75 MG X 30 NACIONAL', '9051', 'EN9051', '12/2029', 20000.0, '24'),
  ('MEE0900010', 'ESTUCHE PRACTIMOL 75 MG X 30 EXPORTACION', '9052', 'EE9052', '12/2029', 20000.0, '24'),
  ('MEE0900011', 'ESTUCHE PRACTIMOL 100 MG X 120', '9053', 'EF9053', '12/2029', 20000.0, '24'),
  ('MEE0900012', 'PROSPECTO PRACTIMOL', '9054', 'PR9054', '12/2029', 60000.0, '24')
) as v(codigo, insumo, analisis, partida, vto, existencias, dp)
where not exists (select 1 from lote_insumo l where l.codigo = v.codigo);

with prod (codigo, nombre, etapa, unidad, partida) as (values
  ('MES0900101', 'GRANULADO/Mezcla madre PRACTIMOL', 'GRANULACION', 'KG', 'PR0001'),
  ('MES0900201', 'COMPRIMIDOS/Granel PRACTIMOL 75 mg', 'COMPRESION', 'UNIDADES', 'PR0001'),
  ('MES0900202', 'COMPRIMIDOS/Granel PRACTIMOL 100 mg', 'COMPRESION', 'UNIDADES', 'PR0001'),
  ('MEP0900301', 'PESADA CUB PRACTIMOL 100 MG', 'PESADA CUBIERTA', 'KG', 'PR0001'),
  ('MES0900302', 'COMPRIMIDOS RECUBIERTOS/PRACTIMOL 100 mg', 'RECUBRIMIENTO', 'UNIDADES', 'PR0001'),
  ('MES0900401', 'BLISTERS/Granel PRACTIMOL 75 mg x 10 NACIONAL', 'BLISTEADO', 'UNIDADES', 'PR0001'),
  ('MES0900402', 'BLISTERS/Granel PRACTIMOL 75 mg x 10 EXPORTACION', 'BLISTEADO', 'UNIDADES', 'PR0001'),
  ('MES0900403', 'FRASCO/GRANEL PRACTIMOL 100 MG X 120', 'ENFRASCADO', 'UNIDADES', 'PR0001'),
  ('PTM0900501', 'PRACTIMOL 75 mg X30 NACIONAL', 'ESTUCHADO', 'UNIDADES', 'PR0001'),
  ('PTM0900502', 'PRACTIMOL 75 mg X30 EXPORTACION', 'ESTUCHADO', 'UNIDADES', 'PR0001'),
  ('PTM0900503', 'PRACTIMOL 100 mg X120', 'ESTUCHADO', 'UNIDADES', 'PR0001'),
  ('MES0900111', 'GRANULADO/PRACTICAP 200 mg', 'GRANULACION', 'KG', 'PC0001'),
  ('MES0900211', 'CAPSULAS/Granel PRACTICAP 200 mg', 'ENCAPSULADO', 'UNIDADES', 'PC0001'),
  ('MES0900411', 'FRASCO/GRANEL PRACTICAP 200 MG X 30', 'ENFRASCADO', 'UNIDADES', 'PC0001'),
  ('MES0900221', '(PANALAB) CAPSULAS/Granel TERCERIX 50 mg', 'GRANULACION + ENCAPSULADO (TERCEROS)', 'UNIDADES', 'TX0001'),
  ('MES0900421', '(PANALAB) BLISTERS/Granel TERCERIX 50 mg x 10', 'BLISTEADO', 'UNIDADES', 'TX0001')
),
-- Los "S" tienen como código el de otro producto de la lista de arriba.
receta (codigo, seq, ins_codigo, factor, um, tipo) as (values
  ('MES0900101', 1, 'MPA0900001', 0.2, 'KGR', 'I'),
  ('MES0900101', 2, 'MPE0900001', 0.5, 'KGR', 'I'),
  ('MES0900101', 3, 'MPE0900002', 0.28, 'KGR', 'I'),
  ('MES0900101', 4, 'MPE0900003', 0.02, 'KGR', 'I'),
  ('MES0900201', 1, 'MES0900101', 0.000375, 'KGR', 'S'),  -- comprimido de 375 mg
  ('MES0900202', 1, 'MES0900101', 0.0005, 'KGR', 'S'),    -- comprimido de 500 mg
  ('MEP0900301', 1, 'MPE0900004', 0.7, 'KGR', 'I'),
  ('MEP0900301', 2, 'MPE0900005', 0.2, 'KGR', 'I'),
  ('MEP0900301', 3, 'MPE0900006', 0.1, 'KGR', 'I'),
  ('MES0900302', 1, 'MES0900202', 1, 'UNID', 'S'),
  ('MES0900302', 2, 'MEP0900301', 0.000015, 'KGR', 'S'),  -- 15 mg de cubierta por comprimido
  ('MES0900401', 1, 'MES0900201', 10, 'UNID', 'S'),
  ('MES0900401', 2, 'MEE0900001', 0.002, 'KGR', 'I'),
  ('MES0900401', 3, 'MEE0900002', 0.0005, 'KGR', 'I'),
  ('MES0900402', 1, 'MES0900201', 10, 'UNID', 'S'),
  ('MES0900402', 2, 'MEE0900001', 0.002, 'KGR', 'I'),
  ('MES0900402', 3, 'MEE0900003', 0.0005, 'KGR', 'I'),
  ('MES0900403', 1, 'MES0900302', 120, 'UNID', 'S'),
  ('MES0900403', 2, 'MEE0900005', 1, 'UNID', 'I'),
  ('MES0900403', 3, 'MEE0900006', 1, 'UNID', 'I'),
  ('MES0900403', 4, 'MEE0900007', 1, 'UNID', 'I'),
  ('PTM0900501', 1, 'MES0900401', 3, 'UNID', 'S'),
  ('PTM0900501', 2, 'MEE0900009', 1, 'UNID', 'I'),
  ('PTM0900501', 3, 'MEE0900012', 1, 'UNID', 'I'),
  ('PTM0900502', 1, 'MES0900402', 3, 'UNID', 'S'),
  ('PTM0900502', 2, 'MEE0900010', 1, 'UNID', 'I'),
  ('PTM0900502', 3, 'MEE0900012', 1, 'UNID', 'I'),
  ('PTM0900503', 1, 'MES0900403', 1, 'UNID', 'S'),
  ('PTM0900503', 2, 'MEE0900011', 1, 'UNID', 'I'),
  ('PTM0900503', 3, 'MEE0900012', 1, 'UNID', 'I'),
  ('MES0900111', 1, 'MPA0900002', 0.5, 'KGR', 'I'),
  ('MES0900111', 2, 'MPE0900001', 0.48, 'KGR', 'I'),
  ('MES0900111', 3, 'MPE0900003', 0.02, 'KGR', 'I'),
  ('MES0900211', 1, 'MES0900111', 0.0004, 'KGR', 'S'),    -- 400 mg por cápsula
  ('MES0900211', 2, 'MEM0900001', 1, 'UNID', 'I'),
  ('MES0900411', 1, 'MES0900211', 30, 'UNID', 'S'),
  ('MES0900411', 2, 'MEE0900005', 1, 'UNID', 'I'),
  ('MES0900411', 3, 'MEE0900006', 1, 'UNID', 'I'),
  ('MES0900411', 4, 'MEE0900008', 1, 'UNID', 'I'),
  ('MES0900221', 1, 'MPA0900003', 0.00005, 'KGR', 'I'),
  ('MES0900221', 2, 'MPE0900001', 0.00025, 'KGR', 'I'),
  ('MES0900221', 3, 'MEM0900001', 1, 'UNID', 'I'),
  ('MES0900421', 1, 'MES0900221', 10, 'UNID', 'S'),
  ('MES0900421', 2, 'MEE0900001', 0.002, 'KGR', 'I'),
  ('MES0900421', 3, 'MEE0900004', 0.0005, 'KGR', 'I')
)
insert into producto_master (codigo, nombre, etapa, unidad, partida, vencimiento, cantidad, insumos)
select p.codigo, p.nombre, p.etapa, p.unidad, p.partida, '12/2028', 1,
  jsonb_agg(jsonb_build_object(
    'codigo', r.ins_codigo,
    'insumo', coalesce(
      (select s.nombre from prod s where s.codigo = r.ins_codigo),
      (select l.insumo from lote_insumo l where l.codigo = r.ins_codigo limit 1)),
    'factor', r.factor, 'um', r.um, 'tipo', r.tipo, 'dp', '24') order by r.seq)
from prod p join receta r on r.codigo = p.codigo
where not exists (select 1 from producto_master m where m.codigo = p.codigo)
group by p.codigo, p.nombre, p.etapa, p.unidad, p.partida;

-- Depósito de cierre: pesadas de cubierta al 23, semielaborados al 39 y lo ya acondicionado (blíster,
-- frasco, estuche) al 24. Respeta los que se hayan cambiado a mano.
update producto_master set deposito = case
    when etapa = 'PESADA CUBIERTA' then '23'
    when etapa in ('GRANULACION', 'COMPRESION', 'ENCAPSULADO', 'RECUBRIMIENTO') then '39'
    when etapa in ('BLISTEADO', 'ENFRASCADO', 'ESTUCHADO') then '24'
    else '' end
where coalesce(deposito, '') = '';

-- Terceros (nombre que empieza con paréntesis): siempre al 45, también sus órdenes pendientes.
update producto_master set deposito = '45' where nombre like '(%';
update orden_produccion set depcierre = '45' where ficha like '(%' and estado = 'pendiente' and reservada;

commit;

-- Que la API de Supabase vea las columnas y funciones nuevas sin esperar.
notify pgrst, 'reload schema';
