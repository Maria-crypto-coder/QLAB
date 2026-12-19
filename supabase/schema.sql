-- GestorPro Producción — esquema de práctica para Supabase.
-- Corré este archivo completo en el SQL Editor de tu proyecto Supabase (Project → SQL Editor → New query).
-- Se puede volver a correr, pero borra las órdenes y los lotes cargados (DROP TABLE al principio).
-- Después corré etapas.sql, que encadena las etapas y agrega las funciones que usa la app.
--
-- Esta es una herramienta de ENTRENAMIENTO (no el sistema real del laboratorio), así que las tablas
-- quedan con una política RLS abierta a la clave "anon" para que cualquiera que practique pueda leer
-- y escribir sin necesidad de loguearse. No uses este esquema para datos reales de producción.

drop table if exists insumo_orden cascade;
drop table if exists orden_produccion cascade;
drop table if exists lote_insumo cascade;
drop table if exists producto_master cascade;
-- Productos "Master": lo que aparece en el desplegable "Master - Nombre del producto" al emitir una
-- orden. `insumos` guarda la composición (receta) como un array de objetos, igual que el maestro de
-- fórmulas del sistema real.
create table producto_master (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  unidad text not null default 'UNIDADES',
  codigo text default '',
  partida text default '',
  vencimiento text default '',
  cantidad numeric default 1,
  insumos jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Lotes de insumos (análisis disponibles por código): lo que ve la ventana "Lotes de insumos" y lo
-- que resuelve "Registros seleccionados" al asignar partidas a una orden.
create table lote_insumo (
  id uuid primary key default gen_random_uuid(),
  codigo text not null,
  insumo text not null,
  analisis text not null,
  partida text default '',
  vto text default '',
  existencias numeric not null default 0,
  dp text default '',
  created_at timestamptz not null default now()
);
create index lote_insumo_codigo_idx on lote_insumo (codigo);

-- Órdenes de producción (OP): fila por orden, como el "Administrador de Órdenes de producción".
create table orden_produccion (
  id uuid primary key default gen_random_uuid(),
  orden integer not null unique,
  fecemi text default '',
  ficha text not null,
  undesc text default 'UNIDADES',
  cantidad numeric not null default 0,
  cantreal numeric default 0,
  mnaavto text default '',
  partida text default '',
  estado text not null default 'pendiente',
  observ text default '',
  codart text default '',
  fcierre text default '',
  hora text default '',
  depdest text default '',
  deposito text default '',
  desestiba text default '',
  desestibau text default '',
  created_at timestamptz not null default now()
);

-- Insumos de cada orden (una fila por insumo consumido): lo que ve "Finalizar Orden de producción".
create table insumo_orden (
  id uuid primary key default gen_random_uuid(),
  orden integer not null references orden_produccion(orden) on delete cascade,
  seq integer default 0,
  codigo text default '',
  insumo text not null,
  analisis text default '',
  partida text default '',
  vto text default '',
  teorica numeric default 0,
  ajuste numeric default 0,
  requerida numeric default 0,
  um text default 'UNID',
  utilizada numeric default 0,
  adicional numeric default 0,
  devuelta numeric default 0,
  descarte numeric default 0,
  disponible numeric default 0,
  stock numeric default 0,
  dp text default '',
  created_at timestamptz not null default now()
);
create index insumo_orden_orden_idx on insumo_orden (orden);

-- RLS abierta: herramienta de práctica sin login, cualquiera con la clave "anon" puede leer/escribir.
alter table producto_master enable row level security;
alter table lote_insumo enable row level security;
alter table orden_produccion enable row level security;
alter table insumo_orden enable row level security;

create policy "anon full access" on producto_master for all using (true) with check (true);
create policy "anon full access" on lote_insumo for all using (true) with check (true);
create policy "anon full access" on orden_produccion for all using (true) with check (true);
create policy "anon full access" on insumo_orden for all using (true) with check (true);

-- ---------------------------------------------------------------------------------------------
-- Datos de ejemplo: insumos (PVC, aluminio, frascos, etiquetas y otros).
-- ---------------------------------------------------------------------------------------------

insert into lote_insumo (codigo, insumo, analisis, partida, vto, existencias, dp) values
  ('MEE0210001', 'PVC ambar 250 µ x 100mm AUV', '2AVHW', '2AVHW', '04/2028', 100000.000, '24'),
  ('MEE0210001', 'PVC ambar 250 µ x 100mm AUV', '2AVHV', '2AVHV', '04/2028', 98166.000, '24'),
  ('MEE0210001', 'PVC ambar 250 µ x 100mm AUV', '2AXEH', '2AXEH', '07/2028', 97704.000, '24'),
  ('MEE0210001', 'PVC ambar 250 µ x 100mm AUV', '2AXEJ', '2AXEJ', '07/2028', 98846.000, '24'),
  ('MEE0210001', 'PVC ambar 250 µ x 100mm AUV', '2BBDQ', '2BBDQ', '07/2028', 97600.000, '24'),
  ('MEE0210002', 'PVC transparente 250 µ x 100mm', 'PV0001', 'PV0001', '09/2028', 54000.000, '24'),
  ('MEE0220001', 'Aluminio ERVEMIN 10mg 100mm', 'AL0012', 'AL0012', '12/2029', 15800.000, '24'),
  ('MEE0220002', 'Aluminio laminado blister 20mm', 'AL0045', 'AL0045', '06/2029', 28750.000, '24'),
  ('MEE0115550', 'TAPA C/PROOF CON ALUMINIO D 28MM', '8069', '8069', '06/2029', 20450.000, '24'),
  ('MEE0203806', 'FRASCO 50ml PLAST BCO ATENIB/CLEAR ND', '7835', '7835', '03/2028', 8920.000, '24'),
  ('MEE0203001', 'Frasco vidrio ámbar 100ml', 'FR0101', 'FR0101', '01/2029', 6400.000, '24'),
  ('MEE0203002', 'Frasco plástico 30ml blanco', 'FR0205', 'FR0205', '02/2029', 12300.000, '24'),
  ('MEE0216033', 'ETIQUETA IPALXANE 75 MG X 21 CAP.', '5758', '5758', '04/2027', 3900.000, '24'),
  ('MEE0216500', 'Etiquetas autoadhesivas genéricas', 'ET0009', 'ET0009', '08/2027', 22000.000, '24'),
  ('MEE0108603', 'CAPSULAS SILICAGEL AZUL X 2 ML', '7101', '7101', '04/2027', 5100.000, '24'),
  ('MEM0204603', 'CAPSULAS N°0 BLANCO/BLANCO', '8167', '8167', '07/2027', 61200.000, '24'),
  ('MES0111493', 'CAPSULAS/Granel IPALXANE 75 MG', '0', 'IP0018A', '12/2028', 7791.000, '24'),
  ('MES0103601', 'POLVO Gdo/Granel Ledane 5mg', '0', 'LE0068', '12/2028', 5715.000, '24'),
  ('MES0203003', 'COMPRIMIDOS/Granel Problock 5 mg', '0', 'PI0076', '11/2028', 869029.000, '24'),
  ('MEP0101403', 'PESADA CUB PROBLOCK 5 MG', '0', 'PI0076', '11/2028', 900000.000, '24'),
  ('MES0216420', 'COMPRIMIDOS/Granel Ivax Ervemin 10mg', '0', 'ER0010', '12/2028', 50000.000, '24'),
  ('MEE0216430', 'Comprimidos ERVEMIN 10 mg', '2CDXC', '2CDXC', '12/2028', 97600.000, '24');

-- ---------------------------------------------------------------------------------------------
-- Datos de ejemplo: productos "master" (con su composición/receta).
-- ---------------------------------------------------------------------------------------------

insert into producto_master (nombre, unidad, codigo, partida, vencimiento, cantidad, insumos) values
  (
    '(Ivax) Ervemin 10 mg', 'UNIDADES', 'MES0216420', '2CDXC', '12/2028', 1,
    '[
      {"codigo":"MEE0216430","insumo":"(Ivax) Comprimidos ERVEMIN 10 mg","factor":10.000,"um":"UNID","tipo":"I","analisis":"2CDXC","vencimiento":"12/2028","stock":97600.000,"dp":"24"},
      {"codigo":"MEE0220001","insumo":"(Ivax) Aluminio ERVEMIN 10mg 100mm","factor":0.0005,"um":"KGR","tipo":"I","analisis":"AL0012","vencimiento":"12/2029","stock":15800.000,"dp":"24"},
      {"codigo":"MEE0210001","insumo":"(Ivax) PVC ambar 250 µ x 100mm AUV","factor":0.002,"um":"UNID","tipo":"I","analisis":"2AVHW","vencimiento":"04/2028","stock":100000.000,"dp":"24"}
    ]'::jsonb
  );

insert into producto_master (nombre, unidad, codigo, partida, vencimiento, cantidad, insumos) values
  (
    'FRASCO/GRANEL IPALXANE 75 MG X 21', 'UNIDADES', 'MES0111493', 'IP0018A', '12/2028', 1,
    '[
      {"codigo":"MEE0108603","insumo":"CAPSULAS SILICAGEL AZUL X 2 ML","factor":1.000,"um":"UNID","tipo":"I","analisis":"7101","vencimiento":"04/2027","stock":5100.000,"dp":"24"},
      {"codigo":"MES0111493","insumo":"CAPSULAS/Granel IPALXANE 75 MG","factor":21.000,"um":"UNID","tipo":"S","analisis":"0","vencimiento":"12/2028","stock":7791.000,"dp":"24"},
      {"codigo":"MEE0216033","insumo":"ETIQUETA IPALXANE 75 MG X 21 CAP.","factor":1.000,"um":"UNID","tipo":"I","analisis":"5758","vencimiento":"04/2027","stock":3900.000,"dp":"24"},
      {"codigo":"MEE0203806","insumo":"FRASCO 50ml PLAST BCO ATENIB/CLEAR ND","factor":1.000,"um":"UNID","tipo":"I","analisis":"7835","vencimiento":"03/2028","stock":8920.000,"dp":"24"},
      {"codigo":"MEE0115550","insumo":"TAPA C/PROOF CON ALUMINIO D 28MM","factor":1.000,"um":"UNID","tipo":"I","analisis":"8069","vencimiento":"06/2029","stock":20450.000,"dp":"24"}
    ]'::jsonb
  );

insert into producto_master (nombre, unidad, codigo, partida, vencimiento, cantidad, insumos) values
  (
    'CAPSULAS/Granel Ledane 5 mg', 'UNIDADES', 'MES0103601', 'LE0068', '12/2028', 1,
    '[
      {"codigo":"MEM0204603","insumo":"CAPSULAS N°0 BLANCO/BLANCO","factor":1.000,"um":"UNID","tipo":"I","analisis":"8167","vencimiento":"07/2027","stock":61200.000,"dp":"24"},
      {"codigo":"MES0103601","insumo":"POLVO Gdo/Granel Ledane 5mg","factor":0.00052,"um":"KGR","tipo":"S","analisis":"0","vencimiento":"12/2028","stock":5715.000,"dp":"24"}
    ]'::jsonb
  ),
  (
    'COMPRIMIDOS RECUBIERTOS/Problock 5 mg', 'UNIDADES', 'MES0203003', 'PI0076', '11/2028', 1,
    '[
      {"codigo":"MES0203003","insumo":"COMPRIMIDOS/Granel Problock 5 mg","factor":1.000,"um":"UNID","tipo":"S","analisis":"0","vencimiento":"11/2028","stock":869029.000,"dp":"24"},
      {"codigo":"MEP0101403","insumo":"PESADA CUB PROBLOCK 5 MG","factor":1.000,"um":"UNID","tipo":"I","analisis":"0","vencimiento":"11/2028","stock":900000.000,"dp":"24"}
    ]'::jsonb
  );

-- ---------------------------------------------------------------------------------------------
-- Datos de ejemplo: órdenes de producción (algunas pendientes, otras ya finalizadas).
-- ---------------------------------------------------------------------------------------------

insert into orden_produccion (orden, fecemi, ficha, undesc, cantidad, cantreal, mnaavto, partida, estado, codart, fcierre, hora, depdest, deposito) values
  (23005, '17/12/2026', '(Ivax) Ervemin 10 mg', 'UNIDADES', 2, 0, '12/2028', '2CDXC', 'pendiente', 'MES0216420', '', '', '', ''),
  (23004, '17/12/2026', 'COMPRIMIDOS RECUBIERTOS/Problock 5 mg', 'UNIDADES', 865513, 865513, '11/2028', 'PI0076', 'finalizada', 'MES0203003', '17/12/2026', '10:15', '24', 'DEPOSITO VALIDADOS'),
  (23003, '17/12/2026', 'BLISTERS/Granel Anastrozol 1mg x 15', 'UNIDADES', 26298, 0, '12/2028', 'AN0056', 'pendiente', 'AN0056', '', '', '', ''),
  (23002, '17/12/2026', 'COMPRIMIDOS/GRANEL IBUZANE 600 MG', 'UNIDADES', 2999626, 0, '12/2028', 'II0003B', 'pendiente', 'II0003B', '', '', '', ''),
  (23001, '17/12/2026', 'PROBLOCK 10 mg X30', 'UNIDADES', 1290, 0, '10/2028', 'PI0075-1', 'pendiente', 'PI0075-1', '', '', '', ''),
  (23000, '16/12/2026', 'COMPRIMIDOS RECUBIERTOS/Anastrozol 1mg', 'UNIDADES', 395740, 394483, '12/2028', 'AN0056', 'finalizada', 'AN0056', '17/12/2026', '09:40', '24', 'DEPOSITO VALIDADOS'),
  (22999, '16/12/2026', 'CAPSULAS/Granel Ledane 5 mg', 'UNIDADES', 5715, 0, '12/2028', 'LE0068', 'pendiente', 'LE0068', '', '', '', ''),
  (22995, '16/12/2026', 'FRASCO/GRANEL IPALXANE 75 MG X 21', 'UNIDADES', 371, 0, '12/2028', 'IP0018A', 'pendiente', 'IP0018A', '', '', '', '');

-- ---------------------------------------------------------------------------------------------
-- Datos de ejemplo: insumos consumidos por cada orden de producción de ejemplo.
-- ---------------------------------------------------------------------------------------------

insert into insumo_orden (orden, seq, codigo, insumo, analisis, partida, vto, teorica, ajuste, requerida, um, utilizada, adicional, devuelta, descarte, disponible, stock, dp) values
  (23004, 1, 'MES0203003', 'COMPRIMIDOS/Granel Problock 5 mg', '0', 'PI0076', '11/2028', 865513.000, 0, 865513.000, 'UNID', 865513.000, 0, 0, 0, 0, 869029.000, '24'),
  (23004, 2, 'MEP0101403', 'PESADA CUB PROBLOCK 5 MG', '0', 'PI0076', '11/2028', 865513.000, 0, 865513.000, 'UNID', 865513.000, 3516, 0, 0, 0, 900000.000, '24'),
  (22999, 1, 'MEM0204603', 'CAPSULAS N°0 BLANCO/BLANCO', '8167', '', '07/2027', 5715.000, 0, 5715.000, 'UNID', 0, 0, 0, 0, 5715.000, 61200.000, '24'),
  (22999, 2, 'MES0103601', 'POLVO Gdo/Granel Ledane 5mg', '0', 'LE0068', '12/2028', 3.000, 0, 3.000, 'KGR', 0, 0, 0, 0, 3.000, 5715.000, '24'),
  (22995, 1, 'MEE0108603', 'CAPSULAS SILICAGEL AZUL X 2 ML', '7101', '', '04/2027', 371.000, 0, 371.000, 'UNID', 0, 0, 0, 0, 371.000, 5100.000, '24'),
  (22995, 2, 'MES0111493', 'CAPSULAS/Granel IPALXANE 75 MG', '0', 'IP0018A', '12/2028', 7791.000, 0, 7791.000, 'UNID', 0, 0, 0, 0, 7791.000, 7791.000, '24'),
  (22995, 3, 'MEE0216033', 'ETIQUETA IPALXANE 75 MG X 21 CAP.', '5758', '', '04/2027', 371.000, 0, 371.000, 'UNID', 0, 0, 0, 0, 371.000, 3900.000, '24'),
  (22995, 4, 'MEE0203806', 'FRASCO 50ml PLAST BCO ATENIB/CLEAR ND', '7835', '', '03/2028', 371.000, 0, 371.000, 'UNID', 0, 0, 0, 0, 371.000, 8920.000, '24'),
  (22995, 5, 'MEE0115550', 'TAPA C/PROOF CON ALUMINIO D 28MM', '8069', '', '06/2029', 371.000, 0, 371.000, 'UNID', 0, 0, 0, 0, 371.000, 20450.000, '24');

