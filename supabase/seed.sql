SET session_replication_role = replica;

--
-- PostgreSQL database dump
--

-- \restrict fEs4FffSUsByOKJbxcIl6GxJCikXKskz8Vhb0ZIAoFzhWEVW7apStGxc2prewhC

-- Dumped from database version 17.6
-- Dumped by pg_dump version 17.6

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Data for Name: audit_log_entries; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: custom_oauth_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: flow_state; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: identities; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: instances; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: oauth_clients; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: sessions; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: mfa_amr_claims; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--


--
-- Data for Name: mfa_factors; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: mfa_challenges; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: oauth_authorizations; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: oauth_client_states; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: oauth_consents; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: one_time_tokens; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: refresh_tokens; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--


--
-- Data for Name: sso_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: saml_providers; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: saml_relay_states; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: sso_domains; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--



--
-- Data for Name: categories; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."categories" ("id", "name", "slug", "code", "created_at", "updated_at") VALUES
	('a1000000-0000-0000-0000-000000000001', 'Blusas', 'blusas', 'BLU', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('a1000000-0000-0000-0000-000000000002', 'Vestidos', 'vestidos', 'VES', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('a1000000-0000-0000-0000-000000000003', 'Conjuntos', 'conjuntos', 'CONJ', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('a1000000-0000-0000-0000-000000000004', 'Pantalones', 'pantalones', 'PAN', '2026-03-21 18:13:17.994851+00', '2026-03-21 18:13:17.994851+00'),
	('a1000000-0000-0000-0000-000000000005', 'Faldas', 'faldas', 'FAL', '2026-03-21 18:13:17.994851+00', '2026-03-21 18:13:17.994851+00'),
	('63745102-1133-4ae7-954a-400acd44e761', 'Lenceria', 'lenceria', 'LEN', '2026-04-01 02:18:07.632545+00', '2026-04-01 02:18:07.632545+00')
ON CONFLICT (name) DO NOTHING;


--
-- Data for Name: collections; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."collections" ("id", "name", "season", "status", "notes", "created_at", "updated_at") VALUES
	('5a28d2bd-b4cb-4995-8871-8a56f7e4c602', 'TEST', NULL, 'OPEN', NULL, '2026-03-23 14:35:46.111826+00', '2026-03-23 14:35:46.111826+00'),
	('336cc8ed-5a4e-450e-9bbb-176fc5757b3f', '2025', NULL, 'OPEN', NULL, '2026-03-24 23:10:01.333477+00', '2026-03-24 23:10:01.333477+00');


--
-- Data for Name: colors; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."colors" ("id", "name", "hex_code", "created_at", "updated_at") VALUES
	('b1000000-0000-0000-0000-000000000001', 'NEGRO', '#000000', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000002', 'BLANCO', '#FFFFFF', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000003', 'ROJO', '#DC2626', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000004', 'AZUL', '#2563EB', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000005', 'VERDE', '#16A34A', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000006', 'AMARILLO', '#EAB308', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000007', 'ROSA', '#EC4899', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000008', 'MORADO', '#9333EA', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000009', 'NARANJA', '#EA580C', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000010', 'GRIS', '#6B7280', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000011', 'CAFE', '#92400E', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000012', 'BEIGE', '#D4B896', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000013', 'TURQUESA', '#14B8A6', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000014', 'CELESTE', '#7DD3FC', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000015', 'FUCSIA', '#E879F9', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000016', 'LILA', '#C084FC', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000017', 'VINO', '#7F1D1D', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000018', 'GUINDO', '#800040', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000019', 'MARINO', '#1E3A8A', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000020', 'CREMA', '#FEF3C7', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000021', 'DORADO', '#F59E0B', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000022', 'PLATEADO', '#D1D5DB', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000023', 'CORAL', '#FB7185', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000024', 'MENTA', '#6EE7B7', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000025', 'LAVANDA', '#DDD6FE', '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b1000000-0000-0000-0000-000000000026', 'PRINT', NULL, '2026-03-21 18:13:17.846782+00', '2026-03-21 18:13:17.994851+00'),
	('b6f9c804-075f-4cb2-b616-e72a3a500dbe', 'ARENA', '#CBBD93', '2026-03-22 23:54:11.277476+00', '2026-03-22 23:54:11.277476+00'),
	('61bee13b-ed8c-44de-ba94-c07d9abead58', 'PLOMO', '#9b9b9b', '2026-03-23 00:05:17.223177+00', '2026-03-23 00:05:17.223177+00')
ON CONFLICT (name) DO NOTHING;


--
-- Data for Name: customers; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."customers" ("id", "name", "email", "phone", "created_at", "note") VALUES
	('31000000-0000-0000-0000-000000000001', 'Cliente de Prueba', 'cliente@test.com', '70012345', '2026-03-21 18:13:17.994851+00', NULL),
	('af4592a3-6850-4bcd-a3f7-bb720af2edd3', 'Alba Colmenares', NULL, '+59162106082', '2026-03-23 23:24:07.53602+00', NULL);


--
-- Data for Name: expenses; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."expenses" ("id", "description", "amount", "category", "date", "note", "created_at", "updated_at") VALUES
	('0454ab48-16b3-4707-b4ff-cb8192c07911', 'Marketing FB', 10, 'Marketing', '2026-03-29', NULL, '2026-03-29 18:30:37.746664+00', '2026-03-29 18:30:37.746664+00'),
	('835b6276-67ae-42ef-9fdf-917745264bff', 'Bolsas', 25, 'Insumos / Bolsas', '2026-03-29', NULL, '2026-03-29 18:11:15.111663+00', '2026-03-29 18:31:20.356694+00'),
	('faf9e78f-3fee-4bb2-b962-88e30f8e41fe', 'Publicidad conjuntos 1  2026-1 ', 100, 'Marketing', '2026-03-31', '1er campana de conjuntos ', '2026-03-30 13:41:03.839945+00', '2026-03-30 13:41:03.839945+00'),
	('804e055c-f16b-4177-8997-37cff29b18e2', 'andas', 50, 'Marketing', '2026-03-30', NULL, '2026-03-30 14:31:40.320828+00', '2026-03-30 14:31:40.320828+00'),
	('57f26150-1fe6-4611-9232-d8f9f3ac48df', 'Impuestos', 100, 'Impuestos & Tasas', '2026-04-01', NULL, '2026-04-01 14:56:10.041044+00', '2026-04-01 14:56:25.667135+00');


--
-- Data for Name: financial_accounts; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."financial_accounts" ("id", "name", "type", "currency", "is_default", "created_at", "updated_at", "color") VALUES
	('80263bc5-9f88-4a56-b5a9-14e968756a0e', 'BCP', 'BANK', 'BOB', true, '2026-03-28 23:02:31.060513+00', '2026-03-28 23:02:31.060513+00', '#3B82F6'),
	('bb6229fb-f69e-40dd-9278-bebb77282382', 'Efectivo', 'CASH', 'BOB', false, '2026-03-28 23:02:31.07839+00', '2026-03-28 23:02:31.07839+00', '#10B981'),
	('dff3a3e4-7850-4463-b09f-3fe3f6b2b160', 'Meru USD', 'DIGITAL_WALLET', 'USD', false, '2026-03-28 23:02:31.084904+00', '2026-03-28 23:02:31.084904+00', '#8B5CF6'),
	('7deeb9e5-7341-4795-a93c-03436f0aa64b', 'Euros Efectivo', 'CASH', 'EUR', false, '2026-03-28 23:02:31.090207+00', '2026-03-28 23:02:31.090207+00', '#F59E0B'),
	('e287cce4-53e9-4694-91c8-1f26d80a4a35', 'Fondos de FB', 'DIGITAL_WALLET', 'BOB', false, '2026-03-30 14:31:15.738202+00', '2026-03-30 14:31:15.738202+00', '#8B5CF6');


--
-- Data for Name: financial_transactions; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."financial_transactions" ("id", "account_id", "type", "amount", "running_balance", "currency", "reference_type", "reference_id", "exchange_rate", "description", "created_at") VALUES
	('e474cbb6-2ffe-43dc-ae7b-071c2f3d8c8e', '80263bc5-9f88-4a56-b5a9-14e968756a0e', 'INCOME', 50.00, 50.00, 'BOB', 'SALE', '1c528ce4-19b3-412a-a167-ea991921e463', NULL, 'Cobro inicial de Venta (Método: QR)', '2026-03-29 02:47:57.720239+00'),
	('11c382c9-301f-4dd4-a870-9fdfbf8c8906', '80263bc5-9f88-4a56-b5a9-14e968756a0e', 'INCOME', 210.00, 260.00, 'BOB', 'SALE', '785f3cb1-992d-4e6c-9de4-f754b8922df6', NULL, 'Cobro inicial de Venta (Método: QR)', '2026-03-29 17:09:00.330229+00'),
	('1ffa7760-eec5-4e9d-a2df-42a43f70c786', '80263bc5-9f88-4a56-b5a9-14e968756a0e', 'EXPENSE', 20.00, 240.00, 'BOB', 'SALE', '785f3cb1-992d-4e6c-9de4-f754b8922df6', NULL, 'Pago Envío Agencia (Venta #785f3cb1-992d-4e6c-9de4-f754b8922df6)', '2026-03-29 17:09:00.35205+00'),
	('922fc0d0-21ab-4fed-8b8a-06763a839189', '80263bc5-9f88-4a56-b5a9-14e968756a0e', 'INCOME', 160.00, 400.00, 'BOB', 'SALE', 'a80509d2-1f82-4c58-b201-a5a48770e667', NULL, 'Cobro inicial de Venta (Método: QR)', '2026-03-29 19:01:04.33873+00'),
	('40d0f9d6-30e8-4a5f-97c6-56a978fb8264', '80263bc5-9f88-4a56-b5a9-14e968756a0e', 'EXPENSE', 10.00, 390.00, 'BOB', 'SALE', 'a80509d2-1f82-4c58-b201-a5a48770e667', NULL, 'Pago Delivery (Venta #a80509d2-1f82-4c58-b201-a5a48770e667)', '2026-03-29 19:01:04.356889+00'),
	('ef40ee40-dc77-41a6-ae4f-ede50a4a0c45', '80263bc5-9f88-4a56-b5a9-14e968756a0e', 'EXPENSE', 5.00, 385.00, 'BOB', 'SALE', 'a80509d2-1f82-4c58-b201-a5a48770e667', NULL, 'AJUSTE: Pago Delivery (Venta #a80509d2-1f82-4c58-b201-a5a48770e667)', '2026-03-29 19:01:30.44973+00'),
	('cd30856e-bd7d-46e3-ac96-8301858de53b', '80263bc5-9f88-4a56-b5a9-14e968756a0e', 'INCOME', 1.00, 386.00, 'BOB', 'SALE', 'a80509d2-1f82-4c58-b201-a5a48770e667', NULL, 'AJUSTE: Cobro inicial de Venta (Método: QR)', '2026-03-29 19:13:56.690341+00'),
	('5b90759e-c9eb-48d4-8bb3-20eb982f5f8e', 'bb6229fb-f69e-40dd-9278-bebb77282382', 'INCOME', 10.00, 10.00, 'BOB', 'SALE', '1c528ce4-19b3-412a-a167-ea991921e463', NULL, 'Abono de Venta (Método: Efectivo)', '2026-03-29 02:48:23.682148+00'),
	('426d704d-1d2c-40a3-9826-0767e533c772', 'bb6229fb-f69e-40dd-9278-bebb77282382', 'INCOME', 200.00, 210.00, 'BOB', 'SALE', '02924c08-e80c-4fa9-85a6-a823f44b1ab0', NULL, 'Cobro inicial de Venta (Método: Efectivo)', '2026-03-29 18:06:57.560529+00'),
	('bbf0fb5b-3243-4e7a-8cba-1df87741156f', 'bb6229fb-f69e-40dd-9278-bebb77282382', 'EXPENSE', 10.00, 200.00, 'BOB', 'OPEX', '0454ab48-16b3-4707-b4ff-cb8192c07911', NULL, 'Gasto Operativo: Marketing FB', '2026-03-29 18:30:37.796665+00'),
	('24ce41c9-3abe-4629-a51b-1922f032a3ab', 'bb6229fb-f69e-40dd-9278-bebb77282382', 'EXPENSE', 25.00, 175.00, 'BOB', 'OPEX', '835b6276-67ae-42ef-9fdf-917745264bff', NULL, 'Gasto Operativo (Editado): Bolsas', '2026-03-29 18:31:20.497364+00'),
	('dd4f7de2-276c-4bec-aefd-c99a35fe1047', '80263bc5-9f88-4a56-b5a9-14e968756a0e', 'INCOME', 1000.00, 1386.00, 'BOB', 'INITIAL_BALANCE', NULL, NULL, 'ajuste', '2026-03-29 19:37:17.690375+00'),
	('13438b8d-c5a2-4823-b84a-fa934088d8c5', 'e287cce4-53e9-4694-91c8-1f26d80a4a35', 'EXPENSE', 50.00, 50.00, 'BOB', 'OPEX', '804e055c-f16b-4177-8997-37cff29b18e2', NULL, 'Gasto Operativo: andas', '2026-03-30 14:31:40.380799+00'),
	('abb9bcdd-3871-431d-81c4-f2b76a416441', '80263bc5-9f88-4a56-b5a9-14e968756a0e', 'EXPENSE', 100.00, 252.00, 'BOB', 'OPEX', '57f26150-1fe6-4611-9232-d8f9f3ac48df', NULL, 'Gasto Operativo (Editado): Impuestos', '2026-04-01 14:56:25.673489+00'),
	('626b01b0-a526-4593-ac6f-88dabbca485c', '80263bc5-9f88-4a56-b5a9-14e968756a0e', 'EXPENSE', 467.00, 919.00, 'BOB', 'TRANSFER', NULL, 9.34, 'Traspaso a Meru USD: Cambio Anthonny Meru', '2026-03-29 21:00:48.279835+00'),
	('eeb0c84d-0d8f-4787-bc19-a55af45568f8', 'bb6229fb-f69e-40dd-9278-bebb77282382', 'INCOME', 40.00, 215.00, 'BOB', 'SALE', '1c528ce4-19b3-412a-a167-ea991921e463', NULL, 'Abono de Venta (Método: Efectivo)', '2026-03-29 21:04:21.88442+00'),
	('b96bee9f-9452-46e6-98b8-2bd92d7e99a3', '80263bc5-9f88-4a56-b5a9-14e968756a0e', 'EXPENSE', 100.00, 1119.00, 'BOB', 'OPEX', 'faf9e78f-3fee-4bb2-b962-88e30f8e41fe', NULL, 'Gasto Operativo: Publicidad conjuntos 1  2026-1 ', '2026-03-30 13:41:03.897691+00'),
	('64efa500-166c-4576-bf3f-0aa2984ce475', '80263bc5-9f88-4a56-b5a9-14e968756a0e', 'EXPENSE', 467.00, 652.00, 'BOB', 'TRANSFER', NULL, 9.34, 'Traspaso a Meru USD: cambio de moneda Anthonny', '2026-03-30 13:43:07.272915+00'),
	('5f3b3534-fa7f-4c77-9b02-5c8a28957f2b', 'dff3a3e4-7850-4463-b09f-3fe3f6b2b160', 'INCOME', 50.00, 50.00, 'USD', 'TRANSFER', NULL, 9.34, 'Recibido desde BCP: Cambio Anthonny Meru', '2026-03-29 21:00:48.322702+00'),
	('61d7edcd-1db9-4ed4-ba03-2fd34f429d8c', 'dff3a3e4-7850-4463-b09f-3fe3f6b2b160', 'EXPENSE', 11.50, 38.50, 'USD', 'PURCHASE_ORDER', 'c90f44d2-0b16-407e-9282-4d783a06a452', 1.15, 'Pago de productos (Editado) - Pedido a SHEIN - Colección 336cc8ed', '2026-03-30 13:24:52.796732+00'),
	('a5ae26cf-f3d5-4c2a-9887-7ad824aeb657', 'dff3a3e4-7850-4463-b09f-3fe3f6b2b160', 'INCOME', 50.00, 88.50, 'USD', 'TRANSFER', NULL, 9.34, 'Recibido desde BCP: cambio de moneda Anthonny', '2026-03-30 13:43:07.304785+00'),
	('cc479b50-deef-4277-b086-0367d8201455', 'dff3a3e4-7850-4463-b09f-3fe3f6b2b160', 'EXPENSE', 6.90, 81.60, 'USD', 'PURCHASE_ORDER', '333d3e81-1e71-4e5e-aafc-62b98aef2a88', 1.15, 'Pago de productos (Editado) - Pedido a Shein - Colección 336cc8ed', '2026-03-30 13:47:40.247051+00'),
	('975d82f4-f102-4e9d-9f02-bf78364d722c', 'dff3a3e4-7850-4463-b09f-3fe3f6b2b160', 'EXPENSE', 46.80, 34.80, 'USD', 'PURCHASE_ORDER', '333d3e81-1e71-4e5e-aafc-62b98aef2a88', 1.17, 'Pago de envío - Pedido de Shein - Colección 336cc8ed', '2026-03-30 13:48:33.774561+00'),
	('91b4658a-e1f9-4abd-be15-e0fccff10262', 'e287cce4-53e9-4694-91c8-1f26d80a4a35', 'INCOME', 100.00, 100.00, 'BOB', 'INITIAL_BALANCE', NULL, NULL, 'Saldo inicial de apertura', '2026-03-30 14:31:15.813219+00');


--
-- Data for Name: products; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."products" ("id", "name", "slug", "description", "category", "brand", "active", "created_at", "updated_at", "category_id") VALUES
	('278d5489-41f1-43e4-af9d-ea32f6cc3f98', 'Conjunto Valeria', 'conjunto-valeria-1774278202555', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.575446+00', '2026-03-23 15:03:22.575446+00', 'a1000000-0000-0000-0000-000000000003'),
	('07a86a16-0c55-48f4-9625-dc3ca0b610c3', 'Conjunto Selene', 'conjunto-selene-1774278202626', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.641396+00', '2026-03-23 15:03:22.641396+00', 'a1000000-0000-0000-0000-000000000003'),
	('bd1adaaf-b8d0-4284-8c8a-eb6986969895', 'Conjunto Aria', 'conjunto-aria-1774278202670', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.686797+00', '2026-03-23 15:03:22.686797+00', 'a1000000-0000-0000-0000-000000000003'),
	('4b6efca2-e489-4dc2-9e71-a2a4c57c535d', 'Conjunto Nadia', 'conjunto-nadia-1774278202711', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.732231+00', '2026-03-23 15:03:22.732231+00', 'a1000000-0000-0000-0000-000000000003'),
	('50f79f21-25a2-4cd1-a36b-4c21a54983cb', 'Conjunto Iriana', 'conjunto-iriana-1774278202764', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.787898+00', '2026-03-23 15:03:22.787898+00', 'a1000000-0000-0000-0000-000000000003'),
	('637037fd-bf9b-4da0-a111-c05781e33cdb', 'Conjunto Eva', 'conjunto-eva-1774278202831', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.84316+00', '2026-03-23 15:03:22.84316+00', 'a1000000-0000-0000-0000-000000000003'),
	('513ff3b4-b7af-4d74-80e6-d95093d7e691', 'Conjunto Liliana', 'conjunto-liliana-1774278202853', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.865269+00', '2026-03-23 15:03:22.865269+00', 'a1000000-0000-0000-0000-000000000003'),
	('717a9d23-4fe7-4475-ac8c-c6bee4e379de', 'Conjunto Nerea', 'conjunto-nerea-1774278202875', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.885502+00', '2026-03-23 15:03:22.885502+00', 'a1000000-0000-0000-0000-000000000003'),
	('86418257-0082-43cc-9577-c05aaa08a4d5', 'Conjunto Cinthia', 'conjunto-cinthia-1774278202886', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.901832+00', '2026-03-23 15:03:22.901832+00', 'a1000000-0000-0000-0000-000000000003'),
	('60ae4e00-2e40-4991-831b-76832b5663c0', 'Conjunto Anais', 'conjunto-anais-1774278202908', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.922629+00', '2026-03-23 15:03:22.922629+00', 'a1000000-0000-0000-0000-000000000003'),
	('d4dda050-dd77-4501-847a-4cc1f8bedb5f', 'Conjunto Romina', 'conjunto-romina-1774278202925', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.93507+00', '2026-03-23 15:03:22.93507+00', 'a1000000-0000-0000-0000-000000000003'),
	('ccaf5e0d-f440-43fa-b0ca-788189e14ed0', 'Conjunto Naia', 'conjunto-naia-1774278202949', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.959489+00', '2026-03-23 15:03:22.959489+00', 'a1000000-0000-0000-0000-000000000003'),
	('2856ef1a-144d-4e28-91f1-deefb439421e', 'Conjunto Nuria', 'conjunto-nuria-1774278202966', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.976097+00', '2026-03-23 15:03:22.976097+00', 'a1000000-0000-0000-0000-000000000003'),
	('d1006065-af10-4db4-ae09-6dcedd8f62e6', 'Conjunto Beatriz', 'conjunto-beatriz-1774278202975', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.985567+00', '2026-03-23 15:03:22.985567+00', 'a1000000-0000-0000-0000-000000000003'),
	('f967145b-5d9a-482a-b422-b852a0f00c12', 'Conjunto Nair', 'conjunto-nair-1774278202986', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:22.99652+00', '2026-03-23 15:03:22.99652+00', 'a1000000-0000-0000-0000-000000000003'),
	('903ee74c-6036-43eb-a7a7-4fbb8f640b71', 'Conjunto Vanesa', 'conjunto-vanesa-1774278202998', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:23.008139+00', '2026-03-23 15:03:23.008139+00', 'a1000000-0000-0000-0000-000000000003'),
	('d782c33f-60c1-4b3e-beef-0d53864b9d4e', 'Conjunto Juliana', 'conjunto-juliana-1774278203009', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:23.019439+00', '2026-03-23 15:03:23.019439+00', 'a1000000-0000-0000-0000-000000000003'),
	('ea390152-8c9e-4f85-85ec-4b41d85b0390', 'Conjunto Diana', 'conjunto-diana-1774278203023', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:23.033177+00', '2026-03-23 15:03:23.033177+00', 'a1000000-0000-0000-0000-000000000003'),
	('7f946bb5-422f-4c7c-a3a2-c9542374fdf7', 'Conjunto Astrid', 'conjunto-astrid-1774278203041', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:23.051465+00', '2026-03-23 15:03:23.051465+00', 'a1000000-0000-0000-0000-000000000003'),
	('3d44c405-fd2e-4ffe-836b-5ff380f5ab7c', 'Conjunto Mariela', 'conjunto-mariela-1774278203053', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:23.062432+00', '2026-03-23 15:03:23.062432+00', 'a1000000-0000-0000-0000-000000000003'),
	('07d71348-c8ec-4cce-b15c-f83a34fcab13', 'Conjunto Tamara', 'conjunto-tamara-1774278203076', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:23.090493+00', '2026-03-23 15:03:23.090493+00', 'a1000000-0000-0000-0000-000000000003'),
	('c005138e-bc89-4f17-b344-96508259b494', 'Conjunto Thalia', 'conjunto-thalia-1774278203097', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:23.108478+00', '2026-03-23 15:03:23.108478+00', 'a1000000-0000-0000-0000-000000000003'),
	('2a5ee692-bf35-42cd-968a-c7c9f8b46cbc', 'Conjunto Dafne', 'conjunto-dafne-1774278203116', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:23.134448+00', '2026-03-23 15:03:23.134448+00', 'a1000000-0000-0000-0000-000000000003'),
	('d078f158-a24b-4beb-896f-0a15f94677bc', 'Conjunto Bianca', 'conjunto-bianca-1774278203164', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 15:03:23.174074+00', '2026-03-23 15:03:23.174074+00', 'a1000000-0000-0000-0000-000000000003'),
	('d0503af0-31c9-4a1d-96c0-24e439ba81ab', 'Conjunto Estela', 'conjunto-estela-1774282997321', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.335485+00', '2026-03-23 16:23:17.335485+00', 'a1000000-0000-0000-0000-000000000003'),
	('7e43ae7e-e0a6-4af8-84f1-1ebf270f0c60', 'Conjunto Agustina', 'conjunto-agustina-1774282997403', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.414897+00', '2026-03-23 16:23:17.414897+00', 'a1000000-0000-0000-0000-000000000003'),
	('a8344d1a-2094-4fbc-872a-46f107b8639b', 'Conjunto Aurora', 'conjunto-aurora-1774282997446', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.45684+00', '2026-03-23 16:23:17.45684+00', 'a1000000-0000-0000-0000-000000000003'),
	('b6bff5a5-fb28-4112-a176-36f75588d571', 'Conjunto Erika', 'conjunto-erika-1774282997488', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.499146+00', '2026-03-23 16:23:17.499146+00', 'a1000000-0000-0000-0000-000000000003'),
	('5f4a9471-b006-4b3b-a607-5a4f7381bf83', 'Conjunto Amira', 'conjunto-amira-1774282997530', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.542339+00', '2026-03-23 16:23:17.542339+00', 'a1000000-0000-0000-0000-000000000003'),
	('0be6c550-42c3-441c-9f2a-69b086916520', 'Conjunto Elena', 'conjunto-elena-1774282997572', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.581412+00', '2026-03-23 16:23:17.581412+00', 'a1000000-0000-0000-0000-000000000003'),
	('1ef64723-86e5-4141-ba67-51a150c30006', 'Conjunto Iris', 'conjunto-iris-1774282997606', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.615573+00', '2026-03-23 16:23:17.615573+00', 'a1000000-0000-0000-0000-000000000003'),
	('e4d9101e-2787-4fd8-9128-9c2cb780e565', 'Conjunto Shirley', 'conjunto-shirley-1774282997637', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.647033+00', '2026-03-23 16:23:17.647033+00', 'a1000000-0000-0000-0000-000000000003'),
	('be466b77-ecff-4505-8b3d-aa4e9abcc770', 'Conjunto Davina', 'conjunto-davina-1774282997670', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.675779+00', '2026-03-23 16:23:17.675779+00', 'a1000000-0000-0000-0000-000000000003'),
	('1d32ac86-bf9d-4aae-96da-c6a386fc3d1f', 'Conjunto Florencia', 'conjunto-florencia-1774282997692', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.702196+00', '2026-03-23 16:23:17.702196+00', 'a1000000-0000-0000-0000-000000000003'),
	('a8ee3d13-1f80-47ad-be61-ce864ad6ab40', 'Conjunto Mariana', 'conjunto-mariana-1774282997729', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.7371+00', '2026-03-23 16:23:17.7371+00', 'a1000000-0000-0000-0000-000000000003'),
	('c3f048e3-f3d5-4091-843b-30c66a35c8fb', 'Conjunto Vilma', 'conjunto-vilma-1774282997755', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.760448+00', '2026-03-23 16:23:17.760448+00', 'a1000000-0000-0000-0000-000000000003'),
	('96b777ae-cc65-4bba-8151-d8fc49dbcb3a', 'Conjunto Rafaela', 'conjunto-rafaela-1774282997787', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.79876+00', '2026-03-23 16:23:17.79876+00', 'a1000000-0000-0000-0000-000000000003'),
	('ba4ef488-6ebc-4806-b472-cd77c06effbe', 'Conjunto Eliana', 'conjunto-eliana-1774282997829', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.83743+00', '2026-03-23 16:23:17.83743+00', 'a1000000-0000-0000-0000-000000000003'),
	('384b0135-296c-4775-8f8e-9c9b7d915260', 'Conjunto Camila', 'conjunto-camila-1774282997861', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.871179+00', '2026-03-23 16:23:17.871179+00', 'a1000000-0000-0000-0000-000000000003'),
	('c4ecc167-93b0-4639-8ac1-af35599deaea', 'Conjunto Arlet', 'conjunto-arlet-1774282997906', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.912726+00', '2026-03-23 16:23:17.912726+00', 'a1000000-0000-0000-0000-000000000003'),
	('269f367b-2dea-4888-8366-48c92020f896', 'Conjunto Dayana', 'conjunto-dayana-1774282997923', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-23 16:23:17.929678+00', '2026-03-23 16:23:17.929678+00', 'a1000000-0000-0000-0000-000000000003'),
	('560e10d2-0f70-4e78-a752-2733bf8c86dd', 'Vestido Laila', 'vestido-laila-1774284207342', NULL, 'Vestidos', 'SHEIN', true, '2026-03-23 16:43:27.352228+00', '2026-03-23 16:43:27.352228+00', 'a1000000-0000-0000-0000-000000000002'),
	('2e003bf6-2731-4ed9-bccb-4664d54ded73', 'Conjunto Adriana', 'conjunto-adriana-1774393844022', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:10:44.054775+00', '2026-03-24 23:10:44.054775+00', 'a1000000-0000-0000-0000-000000000003'),
	('5215b816-9c08-4988-a393-b914a78090e3', 'Conjunto Gabriela', 'conjunto-gabriela-1774393844094', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:10:44.102141+00', '2026-03-24 23:10:44.102141+00', 'a1000000-0000-0000-0000-000000000003'),
	('ba68632a-92ca-46ed-b6a8-cc870ecf19ec', 'Conjunto Karen', 'conjunto-karen-1774393844126', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:10:44.137829+00', '2026-03-24 23:10:44.137829+00', 'a1000000-0000-0000-0000-000000000003'),
	('eeb97de3-45b5-4000-825b-edd6650e9a59', 'Conjunto Fiorela', 'conjunto-fiorela-1774393844169', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:10:44.176263+00', '2026-03-24 23:10:44.176263+00', 'a1000000-0000-0000-0000-000000000003'),
	('5d2db8d6-7bb7-49a9-b231-e06c91341ebf', 'Conjunto Salome', 'conjunto-salome-1774393844194', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:10:44.207101+00', '2026-03-24 23:10:44.207101+00', 'a1000000-0000-0000-0000-000000000003'),
	('1b96f6b1-063c-4934-9ee9-658fb230a470', 'Conjunto Jimena', 'conjunto-jimena-1774393844221', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:10:44.23703+00', '2026-03-24 23:10:44.23703+00', 'a1000000-0000-0000-0000-000000000003'),
	('a7bd5f0b-ba18-41bb-875a-41d3f046e2a8', 'Conjunto Isabela', 'conjunto-isabela-1774394209483', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.501654+00', '2026-03-24 23:16:49.501654+00', 'a1000000-0000-0000-0000-000000000003'),
	('3daaf23c-1f24-435e-a4b4-434934fea334', 'Conjunto Alanis', 'conjunto-alanis-1774394209516', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.523445+00', '2026-03-24 23:16:49.523445+00', 'a1000000-0000-0000-0000-000000000003'),
	('f6e42d9e-f674-4e77-8f54-d056f2522ddc', 'Conjunto Vania', 'conjunto-vania-1774394209529', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.5347+00', '2026-03-24 23:16:49.5347+00', 'a1000000-0000-0000-0000-000000000003'),
	('70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'Vestido Karla', 'vestido-karla', NULL, 'Vestidos', 'SHEIN', true, '2026-03-23 16:43:27.29965+00', '2026-03-27 12:56:18.05381+00', 'a1000000-0000-0000-0000-000000000002'),
	('86b5087b-2a66-4896-b3ca-c4a1b61e16fa', 'Vestido Kathia', 'vestido-kathia', NULL, 'Vestidos', 'SHEIN', true, '2026-03-23 16:43:27.226961+00', '2026-03-27 12:57:07.689314+00', 'a1000000-0000-0000-0000-000000000002'),
	('24d4876b-c420-4e72-af45-f2a6c50c584f', 'Conjunto Celeste', 'conjunto-celeste-1774394209540', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.546442+00', '2026-03-24 23:16:49.546442+00', 'a1000000-0000-0000-0000-000000000003'),
	('ebf09b34-4f22-4cf1-8dd1-87776f4e8214', 'Conjunto Paula', 'conjunto-paula-1774394209568', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.576768+00', '2026-03-24 23:16:49.576768+00', 'a1000000-0000-0000-0000-000000000003'),
	('9386d8d1-77ea-4825-8f67-a4b30992f834', 'Conjunto Renata', 'conjunto-renata-1774394209595', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.602074+00', '2026-03-24 23:16:49.602074+00', 'a1000000-0000-0000-0000-000000000003'),
	('ebfacfe9-4e7e-45a1-b695-5d347b458877', 'Conjunto Sara', 'conjunto-sara-1774394209721', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.729902+00', '2026-03-24 23:16:49.729902+00', 'a1000000-0000-0000-0000-000000000003'),
	('030d75e7-d5c9-4cbe-9f7a-b35c5b94379e', 'Conjunto Victoria', 'conjunto-victoria-1774394209556', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.561852+00', '2026-03-24 23:16:49.561852+00', 'a1000000-0000-0000-0000-000000000003'),
	('33350678-cc3c-4ac8-84bc-a1ea686d4bf1', 'Conjunto Emilia', 'conjunto-emilia-1774394209580', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.589385+00', '2026-03-24 23:16:49.589385+00', 'a1000000-0000-0000-0000-000000000003'),
	('02d969ad-bf73-4d43-8a47-f9458d38e86a', 'Conjunto Vera', 'conjunto-vera-1774394209606', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.611768+00', '2026-03-24 23:16:49.611768+00', 'a1000000-0000-0000-0000-000000000003'),
	('bde8d8ea-7a79-4f17-99e0-2f083a8ef83d', 'Conjunto Glenda', 'conjunto-glenda-1774394209644', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.65326+00', '2026-03-24 23:16:49.65326+00', 'a1000000-0000-0000-0000-000000000003'),
	('385e7bca-eb4c-46b7-a2e9-bee4d0ab7da4', 'Conjunto Mia', 'conjunto-mia-1774394209657', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.667178+00', '2026-03-24 23:16:49.667178+00', 'a1000000-0000-0000-0000-000000000003'),
	('ce32d964-94dd-4ebe-90d7-e4c0ba22808e', 'Conjunto Nivea', 'conjunto-nivea-1774394209707', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.71361+00', '2026-03-24 23:16:49.71361+00', 'a1000000-0000-0000-0000-000000000003'),
	('8e715dd9-bd0e-4a66-9459-21dcf0d134a9', 'Conjunto Luisa', 'conjunto-luisa-1774394209736', NULL, 'Conjuntos', 'SHEIN', true, '2026-03-24 23:16:49.742238+00', '2026-03-24 23:16:49.742238+00', 'a1000000-0000-0000-0000-000000000003'),
	('b03d42e4-c146-44d2-a747-8d64cf8c5d08', 'Vestido Paula', 'vestido-paula-1774395704473', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.499924+00', '2026-03-24 23:41:44.499924+00', 'a1000000-0000-0000-0000-000000000002'),
	('6265d570-810d-4a7f-9263-eacec7021775', 'Vestido Priscila', 'vestido-priscila-1774395704529', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.536955+00', '2026-03-24 23:41:44.536955+00', 'a1000000-0000-0000-0000-000000000002'),
	('b5c7a7d6-9657-4d58-9a12-6c7a904175bf', 'Vestido Mariana', 'vestido-mariana-1774395704558', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.563631+00', '2026-03-24 23:41:44.563631+00', 'a1000000-0000-0000-0000-000000000002'),
	('ad082938-ad59-431f-a12c-ab4c0e116908', 'Vestido Esther', 'vestido-esther-1774395704583', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.586225+00', '2026-03-24 23:41:44.586225+00', 'a1000000-0000-0000-0000-000000000002'),
	('1c0ef5f6-d90b-42dc-ac89-e463b03946b8', 'Vestido Sasha', 'vestido-sasha-1774395704602', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.607541+00', '2026-03-24 23:41:44.607541+00', 'a1000000-0000-0000-0000-000000000002'),
	('31f28b13-7a66-4186-b019-5a71f951ac5e', 'Vestido Aurora', 'vestido-aurora-1774395704619', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.627018+00', '2026-03-24 23:41:44.627018+00', 'a1000000-0000-0000-0000-000000000002'),
	('be0691f6-84b5-4c37-b2b5-c0be543ba1f1', 'Vestido Michele', 'vestido-michele-1774395704644', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.649051+00', '2026-03-24 23:41:44.649051+00', 'a1000000-0000-0000-0000-000000000002'),
	('25ad2f9f-4538-4dc7-a7a6-f49dfae4f170', 'Vestido Noa', 'vestido-noa-1774395704662', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.666595+00', '2026-03-24 23:41:44.666595+00', 'a1000000-0000-0000-0000-000000000002'),
	('608c072c-0822-485d-9223-e9c2e0ad0774', 'Vestido Magdalena', 'vestido-magdalena-1774395704687', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.691272+00', '2026-03-24 23:41:44.691272+00', 'a1000000-0000-0000-0000-000000000002'),
	('54ab42b2-8575-4726-bbf1-55d2dbe727d8', 'Vestido Paola', 'vestido-paola-1774395704708', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.71387+00', '2026-03-24 23:41:44.71387+00', 'a1000000-0000-0000-0000-000000000002'),
	('69e2af2f-8f40-421a-8b25-d3cf39d9d16a', 'Vestido Barbara', 'vestido-barbara-1774395704735', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.738566+00', '2026-03-24 23:41:44.738566+00', 'a1000000-0000-0000-0000-000000000002'),
	('653b0aa8-39e5-403e-b9b6-35eb5d9bfffe', 'Vestido Veronica', 'vestido-veronica-1774395704747', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.75056+00', '2026-03-24 23:41:44.75056+00', 'a1000000-0000-0000-0000-000000000002'),
	('6cf55cc1-4ab0-47fe-a05e-c3779b83f26f', 'Vestido Margarita', 'vestido-margarita-1774395704758', NULL, 'Vestidos', 'SHEIN', true, '2026-03-24 23:41:44.762326+00', '2026-03-24 23:41:44.762326+00', 'a1000000-0000-0000-0000-000000000002'),
	('4772a7ac-9a1b-4993-99b8-d887f0719d71', 'Vestido Nerea', 'vestido-nerea-1774401984051', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.0624+00', '2026-03-25 01:26:24.0624+00', 'a1000000-0000-0000-0000-000000000002'),
	('933416af-362f-4310-aca5-f017daf3e6e4', 'Vestido Rafaela', 'vestido-rafaela-1774401984091', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.099995+00', '2026-03-25 01:26:24.099995+00', 'a1000000-0000-0000-0000-000000000002'),
	('58ea4b06-5da3-482b-9d47-b2f808a4e0d2', 'Vestido Marelisa', 'vestido-marelisa-1774401984111', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.118923+00', '2026-03-25 01:26:24.118923+00', 'a1000000-0000-0000-0000-000000000002'),
	('bfda8906-e1d2-483c-8638-29e17cd6e4a5', 'Vestido Sabrina', 'vestido-sabrina-1774401984133', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.14064+00', '2026-03-25 01:26:24.14064+00', 'a1000000-0000-0000-0000-000000000002'),
	('1517ccbc-b35a-4e02-9a59-de229c761674', 'Vestido Gala', 'vestido-gala-1774401984156', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.163133+00', '2026-03-25 01:26:24.163133+00', 'a1000000-0000-0000-0000-000000000002'),
	('c27558bd-ffbd-4a7d-bb4f-6c430cb0b23f', 'Vestido Ines', 'vestido-ines-1774401984169', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.176553+00', '2026-03-25 01:26:24.176553+00', 'a1000000-0000-0000-0000-000000000002'),
	('bd506174-9b1a-4e93-88c7-d3a7510a8c0a', 'Vestido Maite', 'vestido-maite-1774401984184', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.187877+00', '2026-03-25 01:26:24.187877+00', 'a1000000-0000-0000-0000-000000000002'),
	('c801dcde-a6d5-4a9c-b639-6cf2bf85eb2e', 'Vestido Elena', 'vestido-elena-1774401984191', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.196122+00', '2026-03-25 01:26:24.196122+00', 'a1000000-0000-0000-0000-000000000002'),
	('d03a7956-3851-4a62-9b67-4f44acd1de73', 'Vestido Eva', 'vestido-eva-1774401984201', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.206793+00', '2026-03-25 01:26:24.206793+00', 'a1000000-0000-0000-0000-000000000002'),
	('62937942-d07e-4c8a-a7e1-e652e01d1b11', 'Vestido Laura', 'vestido-laura-1774401984211', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.218391+00', '2026-03-25 01:26:24.218391+00', 'a1000000-0000-0000-0000-000000000002'),
	('63e82e52-0876-4563-8fb8-c7e2df612beb', 'Vestido Ruth', 'vestido-ruth-1774401984225', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.22936+00', '2026-03-25 01:26:24.22936+00', 'a1000000-0000-0000-0000-000000000002'),
	('c50988f1-2208-4b0a-a132-bd8b5e070c9e', 'Vestido Jireh', 'vestido-jireh-1774401984241', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.246647+00', '2026-03-25 01:26:24.246647+00', 'a1000000-0000-0000-0000-000000000002'),
	('65923082-a84b-45a8-bd60-13c10e1b45d5', 'Vestido Norkys', 'vestido-norkys-1774401984253', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.257202+00', '2026-03-25 01:26:24.257202+00', 'a1000000-0000-0000-0000-000000000002'),
	('a813b159-cb35-47fb-9607-9c246de0548d', 'Vestido Karin', 'vestido-karin-1774401984262', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.269401+00', '2026-03-25 01:26:24.269401+00', 'a1000000-0000-0000-0000-000000000002'),
	('f3a61c7a-f9c3-4b4c-bae4-0be16a6b4ee9', 'Vestido Kathe', 'vestido-kathe-1774401984281', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.285733+00', '2026-03-25 01:26:24.285733+00', 'a1000000-0000-0000-0000-000000000002'),
	('56116eff-754c-49a8-b1bd-a136889d495b', 'Vestido Clara', 'vestido-clara-1774401984291', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.295342+00', '2026-03-25 01:26:24.295342+00', 'a1000000-0000-0000-0000-000000000002'),
	('6a657c5c-2e27-4f51-a162-0474b56f1e65', 'Vestido Marisol', 'vestido-marisol-1774401984305', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.309808+00', '2026-03-25 01:26:24.309808+00', 'a1000000-0000-0000-0000-000000000002'),
	('e2fc25ad-0d8f-4ef4-956b-0fd96499a50f', 'Vestido Lourdes', 'vestido-lourdes-1774401984315', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.319247+00', '2026-03-25 01:26:24.319247+00', 'a1000000-0000-0000-0000-000000000002'),
	('05b2225b-0e3e-4262-a9eb-60b12098f9a8', 'Vestido Mariluz', 'vestido-mariluz-1774401984331', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.33813+00', '2026-03-25 01:26:24.33813+00', 'a1000000-0000-0000-0000-000000000002'),
	('bc5d4d96-1f2b-45cc-ab7f-254438caa869', 'Vestido Mayerlin', 'vestido-mayerlin-1774401984343', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.347795+00', '2026-03-25 01:26:24.347795+00', 'a1000000-0000-0000-0000-000000000002'),
	('b2e8058e-7f17-4c45-a484-fe0dd3d13904', 'Vestido Lorena', 'vestido-lorena-1774401984358', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.365955+00', '2026-03-25 01:26:24.365955+00', 'a1000000-0000-0000-0000-000000000002'),
	('56835970-9c2d-4ff3-814e-255ae553b06a', 'Vestido Martina', 'vestido-martina-1774401984380', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.384964+00', '2026-03-25 01:26:24.384964+00', 'a1000000-0000-0000-0000-000000000002'),
	('0c9eb240-908c-4dd0-bc81-4f07c19fe731', 'Vestido Leire', 'vestido-leire-1774401984393', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.401221+00', '2026-03-25 01:26:24.401221+00', 'a1000000-0000-0000-0000-000000000002'),
	('ac94efe8-bb57-439a-9a93-6b132ab3fdb6', 'Blusa Gisela', 'blusa-gisela-1774472571080', NULL, 'Blusas', 'SHEIN', true, '2026-03-25 21:02:51.15684+00', '2026-03-25 21:02:51.15684+00', 'a1000000-0000-0000-0000-000000000001'),
	('daf53e84-23df-4705-8016-6580c67c27fb', 'Blusa Gema', 'blusa-gema-1774472571323', NULL, 'Blusas', 'SHEIN', true, '2026-03-25 21:02:51.367409+00', '2026-03-25 21:02:51.367409+00', 'a1000000-0000-0000-0000-000000000001'),
	('a6b682bd-2667-4061-b93e-2646bf0d9660', 'Blusa Gala', 'blusa-gala-1774472571499', NULL, 'Blusas', 'SHEIN', true, '2026-03-25 21:02:51.515943+00', '2026-03-25 21:02:51.515943+00', 'a1000000-0000-0000-0000-000000000001'),
	('4b04b1df-6b1a-4c1d-983b-c2a75205c5f6', 'Blusa Hanna', 'blusa-hanna-1774472571590', NULL, 'Blusas', 'SHEIN', true, '2026-03-25 21:02:51.621988+00', '2026-03-25 21:02:51.621988+00', 'a1000000-0000-0000-0000-000000000001'),
	('ae888eb2-e43f-44cd-b305-15f336a9749e', 'Blusa Hilary', 'blusa-hilary-1774472571718', NULL, 'Blusas', 'SHEIN', true, '2026-03-25 21:02:51.734673+00', '2026-03-25 21:02:51.734673+00', 'a1000000-0000-0000-0000-000000000001'),
	('36cb6135-d143-41a0-a146-f756462b0f3b', 'Blusa Heidy', 'blusa-heidy-1774472571787', NULL, 'Blusas', 'SHEIN', true, '2026-03-25 21:02:51.795408+00', '2026-03-25 21:02:51.795408+00', 'a1000000-0000-0000-0000-000000000001'),
	('9132250f-d623-4362-bbfa-84c3b9c619a6', 'Blusa Isabel', 'blusa-isabel-1774472571830', NULL, 'Blusas', 'SHEIN', true, '2026-03-25 21:02:51.841203+00', '2026-03-25 21:02:51.841203+00', 'a1000000-0000-0000-0000-000000000001'),
	('0e30d178-572b-49f2-a41b-5fc18bf2d69b', 'Blusa Ivana', 'blusa-ivana-1774472571887', NULL, 'Blusas', 'SHEIN', true, '2026-03-25 21:02:51.898979+00', '2026-03-25 21:02:51.898979+00', 'a1000000-0000-0000-0000-000000000001'),
	('0e4a1158-d9dc-46fa-91b9-d444ccf6bd2f', 'Vestido Leonela', 'vestido-leonela', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.457687+00', '2026-03-27 13:00:07.810634+00', 'a1000000-0000-0000-0000-000000000002'),
	('8d811831-8143-424f-96ed-891f795b66fa', 'Vestido Vania', 'vestido-vania', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.43908+00', '2026-03-27 13:00:27.294643+00', 'a1000000-0000-0000-0000-000000000002'),
	('3f8603fb-973e-49b3-ab92-4b9cddea0557', 'Vestido Sofia', 'vestido-sofia', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.424736+00', '2026-03-27 13:00:43.638409+00', 'a1000000-0000-0000-0000-000000000002'),
	('a7f358ad-0ed5-47dd-95b5-87d5abe140b7', 'Blusa Julia', 'blusa-julia-1774472571941', NULL, 'Blusas', 'SHEIN', true, '2026-03-25 21:02:51.953392+00', '2026-03-25 21:02:51.953392+00', 'a1000000-0000-0000-0000-000000000001'),
	('af6749bd-254d-48e0-82cd-46827201b63f', 'Blusa Juana', 'blusa-juana-1774472571998', NULL, 'Blusas', 'SHEIN', true, '2026-03-25 21:02:52.01898+00', '2026-03-25 21:02:52.01898+00', 'a1000000-0000-0000-0000-000000000001'),
	('b0a43159-e2fc-42d0-98bf-efc333c2c85d', 'Vestido Xiomara', 'vestido-xiomara', NULL, 'Vestidos', 'SHEIN', true, '2026-03-23 16:43:27.393811+00', '2026-03-27 12:54:50.31881+00', 'a1000000-0000-0000-0000-000000000002'),
	('87b2d5f0-c264-4224-97b8-8fbe760393b6', 'Vestido Jana', 'vestido-jana', NULL, 'Vestidos', 'SHEIN', true, '2026-03-25 01:26:24.481622+00', '2026-03-27 12:59:49.250441+00', 'a1000000-0000-0000-0000-000000000002'),
	('6f21366f-e84c-4200-9a74-b5dafc4faddf', 'Lenceria Mod-001', 'lenceria-mod-001-1775009932465', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.487174+00', '2026-04-01 02:18:52.487174+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('1ed70edc-5f04-40de-a111-2ea44cda77eb', 'Lenceria Mod-002', 'lenceria-mod-002-1775009932533', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.549642+00', '2026-04-01 02:18:52.549642+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('c8745579-2a0c-437f-9dd1-5f4a75962c51', 'Lenceria Mod-003', 'lenceria-mod-003-1775009932581', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.600155+00', '2026-04-01 02:18:52.600155+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('7d11a5d9-7fd9-492c-bed2-f9d626fe2b4c', 'Lenceria Mod-004', 'lenceria-mod-004-1775009932619', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.622186+00', '2026-04-01 02:18:52.622186+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('547ee04d-4aaf-4620-b5d7-43802d6f0d36', 'Lenceria Mod-005', 'lenceria-mod-005-1775009932635', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.640656+00', '2026-04-01 02:18:52.640656+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('b9bb3bc9-3b1a-454d-8dca-9419de7a5a6e', 'Lenceria Mod-006', 'lenceria-mod-006-1775009932649', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.651397+00', '2026-04-01 02:18:52.651397+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('fe893beb-942d-405d-ba80-d58ab20850c8', 'Lenceria Mod-007', 'lenceria-mod-007-1775009932661', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.66461+00', '2026-04-01 02:18:52.66461+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('8943c24c-e1f0-4237-a224-390b71b58e57', 'Lenceria Mod-008', 'lenceria-mod-008-1775009932673', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.675615+00', '2026-04-01 02:18:52.675615+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('7bf7bb44-2f87-4a83-a3cf-5aab014e10de', 'Lenceria Mod-009', 'lenceria-mod-009-1775009932684', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.688029+00', '2026-04-01 02:18:52.688029+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('8f431531-6038-45b0-9265-d907d8b32e92', 'Lenceria Mod-010', 'lenceria-mod-010-1775009932702', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.707141+00', '2026-04-01 02:18:52.707141+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('088509f7-7c3e-4c5d-aa2f-0b42ff63f64b', 'Lenceria Mod-011', 'lenceria-mod-011-1775009932722', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.725165+00', '2026-04-01 02:18:52.725165+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('ea0ace9f-1059-4315-be8c-43db6dbee164', 'Lenceria Mod-012', 'lenceria-mod-012-1775009932742', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.745734+00', '2026-04-01 02:18:52.745734+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('d20ddbad-ac84-42e0-9300-e69aff68ffe9', 'Lenceria Mod-013', 'lenceria-mod-013-1775009932760', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.763162+00', '2026-04-01 02:18:52.763162+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('2a5b7e2d-eb87-4260-b1fa-f045e19f88ee', 'Lenceria Mod-014', 'lenceria-mod-014-1775009932782', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.786253+00', '2026-04-01 02:18:52.786253+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('49e8273a-9671-4e99-8ca1-5ddae4f79e68', 'Lenceria Mod-015', 'lenceria-mod-015-1775009932799', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.803284+00', '2026-04-01 02:18:52.803284+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('e9eea41a-ebe6-49a7-b96f-28c00329043b', 'Lenceria Mod-016', 'lenceria-mod-016-1775009932813', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.815475+00', '2026-04-01 02:18:52.815475+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('3b764ed3-37ce-4458-87db-6aa22b96a3a1', 'Lenceria Mod-017', 'lenceria-mod-017-1775009932822', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.825914+00', '2026-04-01 02:18:52.825914+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('6dda877b-d2ae-4492-ba0d-c61de1f3f902', 'Lenceria Mod-018', 'lenceria-mod-018-1775009932840', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.842165+00', '2026-04-01 02:18:52.842165+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('2b27361c-9c9a-42d1-b9bf-9909f967ba93', 'Lenceria Mod-019', 'lenceria-mod-019-1775009932851', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.853722+00', '2026-04-01 02:18:52.853722+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('57daee6d-ed26-4ff1-9392-57db33f3476e', 'Lenceria Mod-020', 'lenceria-mod-020-1775009932862', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.866037+00', '2026-04-01 02:18:52.866037+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('8cdc6394-8986-41ed-8469-cd06dc90042f', 'Lenceria Mod-021', 'lenceria-mod-021-1775009932875', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.877774+00', '2026-04-01 02:18:52.877774+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('297d4aa8-3435-4625-979f-45f6a95a2246', 'Lenceria Mod-022', 'lenceria-mod-022-1775009932884', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.887834+00', '2026-04-01 02:18:52.887834+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('c9efe204-9057-4abf-a1d7-226811ea3af2', 'Lenceria Mod-023', 'lenceria-mod-023-1775009932895', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.897759+00', '2026-04-01 02:18:52.897759+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('40d45caf-20ff-4f39-8078-4dbe9cb8e1d1', 'Lenceria Mod-024', 'lenceria-mod-024-1775009932907', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.909557+00', '2026-04-01 02:18:52.909557+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('c61ee1d6-3a1b-49a4-8828-e765679ca135', 'Lenceria Mod-025', 'lenceria-mod-025-1775009932916', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.918249+00', '2026-04-01 02:18:52.918249+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('1a93a397-2296-4042-9e5c-1d73eac502df', 'Lenceria Mod-026', 'lenceria-mod-026-1775009932923', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.924983+00', '2026-04-01 02:18:52.924983+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('002219f2-6a21-42c1-8773-acb924767e3d', 'Lenceria Mod-027', 'lenceria-mod-027-1775009932930', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.932868+00', '2026-04-01 02:18:52.932868+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('25148367-5f3e-4d63-84a7-6bfbf86f288b', 'Lenceria Mod-028', 'lenceria-mod-028-1775009932938', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.940577+00', '2026-04-01 02:18:52.940577+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('f2791aca-002d-40ed-8b51-8f64d7907ffb', 'Lenceria Mod-029', 'lenceria-mod-029-1775009932946', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.948182+00', '2026-04-01 02:18:52.948182+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('c5e9dadb-46d0-48fe-a802-386f8f8e469f', 'Lenceria Mod-030', 'lenceria-mod-030-1775009932953', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.955715+00', '2026-04-01 02:18:52.955715+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('bf3f9d18-f460-4144-acdd-608afbad4853', 'Lenceria Mod-031', 'lenceria-mod-031-1775009932960', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.962823+00', '2026-04-01 02:18:52.962823+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('a1c39bdc-116d-4628-9cfd-7dbb94ef30c1', 'Lenceria Mod-032', 'lenceria-mod-032-1775009932967', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.969241+00', '2026-04-01 02:18:52.969241+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('70781bbd-c9cb-410a-a775-76861d61373d', 'Lenceria Mod-033', 'lenceria-mod-033-1775009932973', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.975925+00', '2026-04-01 02:18:52.975925+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('5189056d-47a1-48ae-9e3b-dcfcf7fc8cfe', 'Lenceria Mod-034', 'lenceria-mod-034-1775009932980', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.982626+00', '2026-04-01 02:18:52.982626+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('50a1a95c-1559-441c-9640-4bad0c25d283', 'Lenceria Mod-035', 'lenceria-mod-035-1775009932987', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.988621+00', '2026-04-01 02:18:52.988621+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('a1152387-a8ff-47aa-8368-e59f5f67e37d', 'Lenceria Mod-036', 'lenceria-mod-036-1775009932992', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:52.994358+00', '2026-04-01 02:18:52.994358+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('b29d8738-02e6-43bc-b373-adbc0384c5bc', 'Lenceria Mod-037', 'lenceria-mod-037-1775009932999', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.000771+00', '2026-04-01 02:18:53.000771+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('a2c44817-81cd-437b-a07a-9d76043e18e5', 'Lenceria Mod-038', 'lenceria-mod-038-1775009933006', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.007513+00', '2026-04-01 02:18:53.007513+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('07c083c5-ec12-4248-892c-a525adb54106', 'Lenceria Mod-039', 'lenceria-mod-039-1775009933012', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.014031+00', '2026-04-01 02:18:53.014031+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('f99d4ea1-a0c5-43fe-88ff-e0e42508417f', 'Lenceria Mod-040', 'lenceria-mod-040-1775009933018', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.019711+00', '2026-04-01 02:18:53.019711+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('666b667d-7910-46c7-9f19-8fdec2e828d3', 'Lenceria Mod-041', 'lenceria-mod-041-1775009933024', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.026166+00', '2026-04-01 02:18:53.026166+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('d9b071a2-3951-4f34-8c95-cebad1569ec9', 'Lenceria Mod-042', 'lenceria-mod-042-1775009933034', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.036533+00', '2026-04-01 02:18:53.036533+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('8a624baa-d8e8-42ce-82b6-7bd24f802d31', 'Lenceria Mod-043', 'lenceria-mod-043-1775009933043', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.044927+00', '2026-04-01 02:18:53.044927+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('f5d872e0-f041-46a7-9ea1-e2a6fbc3ad89', 'Lenceria Mod-044', 'lenceria-mod-044-1775009933052', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.055033+00', '2026-04-01 02:18:53.055033+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('38ed1089-de94-4efc-b312-03cd4c66449f', 'Lenceria Mod-045', 'lenceria-mod-045-1775009933064', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.066461+00', '2026-04-01 02:18:53.066461+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('273ace22-8822-4721-bccd-b823a5814692', 'Lenceria Mod-046', 'lenceria-mod-046-1775009933072', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.074056+00', '2026-04-01 02:18:53.074056+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('7fbf3d3d-f0d4-410e-ab08-b53dd8fc8c7d', 'Lenceria Mod-047', 'lenceria-mod-047-1775009933088', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.091371+00', '2026-04-01 02:18:53.091371+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('077552f3-80f5-4f4b-b2c3-af4c49176f80', 'Lenceria Mod-048', 'lenceria-mod-048-1775009933103', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.107805+00', '2026-04-01 02:18:53.107805+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('0429de2d-331a-4cf2-b605-d26077fe450e', 'Lenceria Mod-049', 'lenceria-mod-049-1775009933113', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.114857+00', '2026-04-01 02:18:53.114857+00', '63745102-1133-4ae7-954a-400acd44e761'),
	('952ffdf3-1413-42e8-9c44-b789e0706fe1', 'Lenceria Mod-050', 'lenceria-mod-050-1775009933129', NULL, 'Lenceria', 'SHEIN', true, '2026-04-01 02:18:53.13341+00', '2026-04-01 02:18:53.13341+00', '63745102-1133-4ae7-954a-400acd44e761');


--
-- Data for Name: product_variants; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."product_variants" ("id", "product_id", "sku", "price", "color", "size", "created_at", "updated_at", "compare_at_price", "cost_eur", "shipping_eur", "exchange_rate", "cost_price_bs", "color_id") VALUES
	('546a9979-7c9e-497c-91ea-2c78020b651f', 'd0503af0-31c9-4a1d-96c0-24e439ba81ab', 'CONJQA54-BEIGE-S', 400, 'BEIGE', 'S', '2026-03-23 16:23:17.384973+00', '2026-03-23 16:23:17.384973+00', NULL, 12.78, 0, 12, 153.35999999999999, 'b1000000-0000-0000-0000-000000000012'),
	('031970c5-e403-44d5-992b-6a7023d5e6a5', 'd0503af0-31c9-4a1d-96c0-24e439ba81ab', 'CONJQA54-BEIGE-M', 400, 'BEIGE', 'M', '2026-03-23 16:23:17.384973+00', '2026-03-23 16:23:17.384973+00', NULL, 12.78, 0, 12, 153.35999999999999, 'b1000000-0000-0000-0000-000000000012'),
	('7eb0cafb-867d-4cfc-8e3c-bc0bb7177327', 'a8344d1a-2094-4fbc-872a-46f107b8639b', 'CONJ2VH8-BEIGE-S', 380, 'BEIGE', 'S', '2026-03-23 16:23:17.480005+00', '2026-03-23 16:23:17.480005+00', NULL, 5.23, 0, 12, 62.760000000000005, 'b1000000-0000-0000-0000-000000000012'),
	('6893ba89-dbe4-49d4-be8a-a056cc1e5b33', 'a8344d1a-2094-4fbc-872a-46f107b8639b', 'CONJ2VH8-BEIGE-M', 380, 'BEIGE', 'M', '2026-03-23 16:23:17.480005+00', '2026-03-23 16:23:17.480005+00', NULL, 5.23, 0, 12, 62.760000000000005, 'b1000000-0000-0000-0000-000000000012'),
	('106571c1-a28e-492f-9698-d5f8123b5459', '5f4a9471-b006-4b3b-a607-5a4f7381bf83', 'CONJABUI-BEIGE-S', 400, 'BEIGE', 'S', '2026-03-23 16:23:17.564122+00', '2026-03-23 16:23:17.564122+00', NULL, 9.98, 0, 12, 119.76, 'b1000000-0000-0000-0000-000000000012'),
	('fdbdcc31-ef05-4d61-813b-5a269c23d8a3', '1ef64723-86e5-4141-ba67-51a150c30006', 'CONJTHQS-CREMA-S', 400, 'CREMA', 'S', '2026-03-23 16:23:17.63083+00', '2026-03-23 16:23:17.63083+00', NULL, 12.25, 0, 12, 147, 'b1000000-0000-0000-0000-000000000020'),
	('4d8a5458-5341-4837-b120-80dff272e64a', '1ef64723-86e5-4141-ba67-51a150c30006', 'CONJTHQS-CREMA-M', 400, 'CREMA', 'M', '2026-03-23 16:23:17.63083+00', '2026-03-23 16:23:17.63083+00', NULL, 12.25, 0, 12, 147, 'b1000000-0000-0000-0000-000000000020'),
	('3c36a1d1-d4ec-421a-b2fd-59772f1ea751', 'be466b77-ecff-4505-8b3d-aa4e9abcc770', 'CONJBNBO-NEGRO-S', 400, 'NEGRO', 'S', '2026-03-23 16:23:17.689022+00', '2026-03-23 16:23:17.689022+00', NULL, 10.25, 0, 12, 123, 'b1000000-0000-0000-0000-000000000001'),
	('431153a0-5248-4a4c-8b5b-24f39d92fb73', 'be466b77-ecff-4505-8b3d-aa4e9abcc770', 'CONJBNBO-NEGRO-M', 400, 'NEGRO', 'M', '2026-03-23 16:23:17.689022+00', '2026-03-23 16:23:17.689022+00', NULL, 10.25, 0, 12, 123, 'b1000000-0000-0000-0000-000000000001'),
	('9b8fd532-bd92-442a-bf9f-1b2587e31e67', 'be466b77-ecff-4505-8b3d-aa4e9abcc770', 'CONJBNBO-BEIGE-S', 400, 'BEIGE', 'S', '2026-03-23 16:23:17.689022+00', '2026-03-23 16:23:17.689022+00', NULL, 9.68, 0, 12, 116.16, 'b1000000-0000-0000-0000-000000000012'),
	('cbe9d992-b612-482b-ac56-0bd8abf530e3', 'be466b77-ecff-4505-8b3d-aa4e9abcc770', 'CONJBNBO-BEIGE-M', 400, 'BEIGE', 'M', '2026-03-23 16:23:17.689022+00', '2026-03-23 16:23:17.689022+00', NULL, 9.68, 0, 12, 116.16, 'b1000000-0000-0000-0000-000000000012'),
	('c05c2276-e1a3-4342-a25e-a71626ed0c94', 'a8ee3d13-1f80-47ad-be61-ce864ad6ab40', 'CONJSZLJ-BEIGE-S', 400, 'BEIGE', 'S', '2026-03-23 16:23:17.750111+00', '2026-03-23 16:23:17.750111+00', NULL, 11.64, 0, 12, 139.68, 'b1000000-0000-0000-0000-000000000012'),
	('702ea11e-35ae-458a-a12a-5a75c4c9e5c4', '96b777ae-cc65-4bba-8151-d8fc49dbcb3a', 'CONJOISU-CAFE-S', 420, 'CAFE', 'S', '2026-03-23 16:23:17.821305+00', '2026-03-23 16:23:17.821305+00', NULL, 13.67, 0, 12, 164.04, 'b1000000-0000-0000-0000-000000000011'),
	('719ba8a3-01d6-4480-8756-38914c4d94fc', '96b777ae-cc65-4bba-8151-d8fc49dbcb3a', 'CONJOISU-CAFE-M', 420, 'CAFE', 'M', '2026-03-23 16:23:17.821305+00', '2026-03-23 16:23:17.821305+00', NULL, 13.67, 0, 12, 164.04, 'b1000000-0000-0000-0000-000000000011'),
	('fb766a4c-d79f-45bc-9198-356cf0feb046', '96b777ae-cc65-4bba-8151-d8fc49dbcb3a', 'CONJOISU-VERDE-M', 420, 'VERDE', 'M', '2026-03-23 16:23:17.821305+00', '2026-03-23 16:23:17.821305+00', NULL, 13.67, 0, 12, 164.04, 'b1000000-0000-0000-0000-000000000005'),
	('8832805e-2133-4a05-9b7e-88db23c907af', '384b0135-296c-4775-8f8e-9c9b7d915260', 'CONJSWYF-PLOMO-S', 420, 'PLOMO', 'S', '2026-03-23 16:23:17.893496+00', '2026-03-23 16:23:17.893496+00', NULL, 12.29, 0, 12, 147.48, '61bee13b-ed8c-44de-ba94-c07d9abead58'),
	('2abc9ab5-49af-4cb8-bd41-30b83d759793', '384b0135-296c-4775-8f8e-9c9b7d915260', 'CONJSWYF-PLOMO-M', 420, 'PLOMO', 'M', '2026-03-23 16:23:17.893496+00', '2026-03-23 16:23:17.893496+00', NULL, 12.29, 0, 12, 147.48, '61bee13b-ed8c-44de-ba94-c07d9abead58'),
	('32a01e3a-abb2-4dab-ae48-2ddc645ed63d', '269f367b-2dea-4888-8366-48c92020f896', 'CONJAFW6-BEIGE-S', 400, 'BEIGE', 'S', '2026-03-23 16:23:17.940875+00', '2026-03-23 16:23:17.940875+00', NULL, 10.25, 0, 12, 123, 'b1000000-0000-0000-0000-000000000012'),
	('f0cb6f6a-e053-46e6-bb67-aea07091eb97', '4772a7ac-9a1b-4993-99b8-d887f0719d71', 'VES6G8I-BLANCO-M', 220, 'BLANCO', 'M', '2026-03-25 01:26:24.084554+00', '2026-03-27 12:59:17.367203+00', NULL, 4.11, 0.30, 16, 70.56, 'b1000000-0000-0000-0000-000000000002'),
	('10707ded-4c85-4476-abf1-6d257b026787', '269f367b-2dea-4888-8366-48c92020f896', 'CONJAFW6-BEIGE-M', 400, 'BEIGE', 'M', '2026-03-23 16:23:17.940875+00', '2026-03-23 16:49:07.488919+00', NULL, 10.25, 0, 12, 123, 'b1000000-0000-0000-0000-000000000012'),
	('71a4fd66-5d8f-4513-a963-06966905f697', 'e4d9101e-2787-4fd8-9128-9c2cb780e565', 'CONJYP60-CAFE-S', 400, 'CAFE', 'S', '2026-03-24 23:16:49.643459+00', '2026-03-24 23:16:49.643459+00', NULL, 11.04, 0, 16, 176.64, 'b1000000-0000-0000-0000-000000000011'),
	('e63d74e8-2f9b-46a1-81eb-29a4e99496ae', '385e7bca-eb4c-46b7-a2e9-bee4d0ab7da4', 'CONJWLIO-CELESTE-S', 400, 'CELESTE', 'S', '2026-03-24 23:16:49.687918+00', '2026-03-24 23:16:49.687918+00', NULL, 6.99, 0, 16, 111.84, 'b1000000-0000-0000-0000-000000000014'),
	('12f0b0d5-6401-4ccb-9350-991b18713852', '385e7bca-eb4c-46b7-a2e9-bee4d0ab7da4', 'CONJWLIO-PLOMO-M', 400, 'PLOMO', 'M', '2026-03-24 23:16:49.687918+00', '2026-03-24 23:16:49.687918+00', NULL, 9.32, 0, 16, 149.12, '61bee13b-ed8c-44de-ba94-c07d9abead58'),
	('177afa1a-f048-47ab-941f-53a70b4030ab', '933416af-362f-4310-aca5-f017daf3e6e4', 'VESFZ3M-BLANCO-L', 200, 'BLANCO', 'L', '2026-03-25 01:26:24.10938+00', '2026-03-27 12:59:17.367203+00', NULL, 3.77, 0.30, 16, 65.12, 'b1000000-0000-0000-0000-000000000002'),
	('19815bd2-0fff-46bc-abff-f8a4aeac1694', 'ba68632a-92ca-46ed-b6a8-cc870ecf19ec', 'CONJ4P4X-BEIGE-L', 300, 'BEIGE', 'L', '2026-03-24 23:10:44.160415+00', '2026-03-29 23:12:41.010521+00', NULL, 5.65, 25.00, 12, 367.80, 'b1000000-0000-0000-0000-000000000012'),
	('60b18f19-0739-43ea-9f0a-dc03b710c01d', 'ba68632a-92ca-46ed-b6a8-cc870ecf19ec', 'CONJ4P4X-VERDE-M', 300, 'VERDE', 'M', '2026-03-24 23:10:44.160415+00', '2026-03-29 23:12:41.010521+00', NULL, 7.53, 25.00, 12, 390.36, 'b1000000-0000-0000-0000-000000000005'),
	('0cb5dff0-95a4-465e-b981-1013b712a481', '5d2db8d6-7bb7-49a9-b231-e06c91341ebf', 'CONJ90NV-ROSA-S', 250, 'ROSA', 'S', '2026-03-24 23:10:44.22015+00', '2026-03-29 23:12:41.010521+00', NULL, 10, 25.00, 12, 420.00, 'b1000000-0000-0000-0000-000000000007'),
	('9d6e94f2-291f-4037-b549-fdbbbd86e761', '2e003bf6-2731-4ed9-bccb-4664d54ded73', 'CONJFUCS-BEIGE-M', 300, 'BEIGE', 'M', '2026-03-24 23:10:44.084612+00', '2026-03-29 23:12:41.010521+00', NULL, 4.77, 25.00, 12, 357.24, 'b1000000-0000-0000-0000-000000000012'),
	('4749f08f-bd7e-4646-abfc-33051502edac', '7e43ae7e-e0a6-4af8-84f1-1ebf270f0c60', 'CONJUV08-CELESTE-M', 400, 'CELESTE', 'M', '2026-03-23 16:23:17.43576+00', '2026-03-23 16:23:17.43576+00', NULL, 10.48, 0, 12, 125.76, 'b1000000-0000-0000-0000-000000000014'),
	('af788a55-e9d4-444e-8770-ec810b5113a2', '7e43ae7e-e0a6-4af8-84f1-1ebf270f0c60', 'CONJUV08-AZUL-M', 400, 'AZUL', 'M', '2026-03-23 16:23:17.43576+00', '2026-03-23 16:23:17.43576+00', NULL, 10.81, 0, 12, 129.72, 'b1000000-0000-0000-0000-000000000004'),
	('c3f84d8a-58ca-4c0d-8fea-bda14a4be978', '7e43ae7e-e0a6-4af8-84f1-1ebf270f0c60', 'CONJUV08-CELESTE-S', 400, 'CELESTE', 'S', '2026-03-23 16:23:17.43576+00', '2026-03-23 16:23:17.43576+00', NULL, 10.48, 0, 12, 125.76, 'b1000000-0000-0000-0000-000000000014'),
	('25095467-d840-478e-9e00-174cf2fe1732', '7e43ae7e-e0a6-4af8-84f1-1ebf270f0c60', 'CONJUV08-AZUL-S', 400, 'AZUL', 'S', '2026-03-23 16:23:17.43576+00', '2026-03-23 16:23:17.43576+00', NULL, 10.81, 0, 12, 129.72, 'b1000000-0000-0000-0000-000000000004'),
	('998ac502-3c4c-4161-8822-8871db15a9de', '7e43ae7e-e0a6-4af8-84f1-1ebf270f0c60', 'CONJUV08-ARENA-S', 400, 'ARENA', 'S', '2026-03-23 16:23:17.43576+00', '2026-03-23 16:23:17.43576+00', NULL, 9.97, 0, 12, 119.64000000000001, 'b6f9c804-075f-4cb2-b616-e72a3a500dbe'),
	('625e36fb-5308-4500-b683-c77c6831c9fe', '7e43ae7e-e0a6-4af8-84f1-1ebf270f0c60', 'CONJUV08-BEIGE-S', 400, 'BEIGE', 'S', '2026-03-23 16:23:17.43576+00', '2026-03-23 16:23:17.43576+00', NULL, 11.96, 0, 12, 143.52, 'b1000000-0000-0000-0000-000000000012'),
	('c9b659fd-55db-447e-8019-891ee3831f7f', '7e43ae7e-e0a6-4af8-84f1-1ebf270f0c60', 'CONJUV08-BEIGE-M', 400, 'BEIGE', 'M', '2026-03-23 16:23:17.43576+00', '2026-03-23 16:23:17.43576+00', NULL, 11.96, 0, 12, 143.52, 'b1000000-0000-0000-0000-000000000012'),
	('9e05a454-19de-4042-a40d-c2b9ae2fe4c5', '7e43ae7e-e0a6-4af8-84f1-1ebf270f0c60', 'CONJUV08-ARENA-M', 400, 'ARENA', 'M', '2026-03-23 16:23:17.43576+00', '2026-03-23 16:23:17.43576+00', NULL, 9.97, 0, 12, 119.64000000000001, 'b6f9c804-075f-4cb2-b616-e72a3a500dbe'),
	('13759e9d-805e-411e-b4b4-511ee4f4ed7f', 'b6bff5a5-fb28-4112-a176-36f75588d571', 'CONJFKGM-BEIGE-S', 400, 'BEIGE', 'S', '2026-03-23 16:23:17.518836+00', '2026-03-23 16:23:17.518836+00', NULL, 12.25, 0, 12, 147, 'b1000000-0000-0000-0000-000000000012'),
	('04d1111e-2d3c-4d4f-89b4-152de5328f82', '0be6c550-42c3-441c-9f2a-69b086916520', 'CONJK7JA-PLOMO-M', 400, 'PLOMO', 'M', '2026-03-23 16:23:17.602284+00', '2026-03-23 16:23:17.602284+00', NULL, 11.64, 0, 12, 139.68, '61bee13b-ed8c-44de-ba94-c07d9abead58'),
	('def982fe-1618-4dc2-9058-5b490610aed4', 'e4d9101e-2787-4fd8-9128-9c2cb780e565', 'CONJPF5X-CELESTE-S', 400, 'CELESTE', 'S', '2026-03-23 16:23:17.665399+00', '2026-03-23 16:23:17.665399+00', NULL, 9.5, 0, 12, 114, 'b1000000-0000-0000-0000-000000000014'),
	('a28d95e1-814d-4975-bfbf-ce714cc5ad58', 'e4d9101e-2787-4fd8-9128-9c2cb780e565', 'CONJPF5X-CAFE-M', 400, 'CAFE', 'M', '2026-03-23 16:23:17.665399+00', '2026-03-23 16:23:17.665399+00', NULL, 9.85, 0, 12, 118.19999999999999, 'b1000000-0000-0000-0000-000000000011'),
	('1fba9930-4c71-4828-8eaa-f9f770a93ca7', '1d32ac86-bf9d-4aae-96da-c6a386fc3d1f', 'CONJY4OP-NEGRO-S', 400, 'NEGRO', 'S', '2026-03-23 16:23:17.719+00', '2026-03-23 16:23:17.719+00', NULL, 9.97, 0, 12, 119.64000000000001, 'b1000000-0000-0000-0000-000000000001'),
	('53f4fcd1-e43a-492f-9656-4a1a8ce6ea30', '1d32ac86-bf9d-4aae-96da-c6a386fc3d1f', 'CONJY4OP-CAFE-M', 400, 'CAFE', 'M', '2026-03-23 16:23:17.719+00', '2026-03-23 16:23:17.719+00', NULL, 10.25, 0, 12, 123, 'b1000000-0000-0000-0000-000000000011'),
	('5ba905be-d5bb-439a-9104-a8343e3d5e60', '1d32ac86-bf9d-4aae-96da-c6a386fc3d1f', 'CONJY4OP-CAFE-S', 400, 'CAFE', 'S', '2026-03-23 16:23:17.719+00', '2026-03-23 16:23:17.719+00', NULL, 10.25, 0, 12, 123, 'b1000000-0000-0000-0000-000000000011'),
	('b6197906-8be8-47de-8cfd-86703ca491d6', '1d32ac86-bf9d-4aae-96da-c6a386fc3d1f', 'CONJY4OP-CELESTE-S', 400, 'CELESTE', 'S', '2026-03-23 16:23:17.719+00', '2026-03-23 16:23:17.719+00', NULL, 10.25, 0, 12, 123, 'b1000000-0000-0000-0000-000000000014'),
	('410b52c3-471f-4873-84a5-f2e45a59e6b5', '1d32ac86-bf9d-4aae-96da-c6a386fc3d1f', 'CONJY4OP-CELESTE-M', 400, 'CELESTE', 'M', '2026-03-23 16:23:17.719+00', '2026-03-23 16:23:17.719+00', NULL, 10.25, 0, 12, 123, 'b1000000-0000-0000-0000-000000000014'),
	('4b6634a5-4214-45cd-b721-99b11c9f254f', 'c3f048e3-f3d5-4091-843b-30c66a35c8fb', 'CONJLKK0-NEGRO-M', 400, 'NEGRO', 'M', '2026-03-23 16:23:17.775568+00', '2026-03-23 16:23:17.775568+00', NULL, 10.25, 0, 12, 123, 'b1000000-0000-0000-0000-000000000001'),
	('74c29096-58de-402c-9e6b-4d6fd9a14a4b', 'c3f048e3-f3d5-4091-843b-30c66a35c8fb', 'CONJLKK0-NEGRO-S', 400, 'NEGRO', 'S', '2026-03-23 16:23:17.775568+00', '2026-03-23 16:23:17.775568+00', NULL, 10.24, 0, 12, 122.88, 'b1000000-0000-0000-0000-000000000001'),
	('6004ad28-6996-4d5b-80a9-690ec361a706', 'ba4ef488-6ebc-4806-b472-cd77c06effbe', 'CONJWUP0-ROJO-S', 420, 'ROJO', 'S', '2026-03-23 16:23:17.854313+00', '2026-03-23 16:23:17.854313+00', NULL, 14.09, 0, 12, 169.07999999999998, 'b1000000-0000-0000-0000-000000000003'),
	('f24b0389-f71a-4dd3-85e6-cab18f5c976f', 'ba4ef488-6ebc-4806-b472-cd77c06effbe', 'CONJWUP0-ROJO-M', 420, 'ROJO', 'M', '2026-03-23 16:23:17.854313+00', '2026-03-23 16:23:17.854313+00', NULL, 14.09, 0, 12, 169.07999999999998, 'b1000000-0000-0000-0000-000000000003'),
	('c9467181-befb-4f4f-95d2-2864a600eeb1', 'c4ecc167-93b0-4639-8ac1-af35599deaea', 'CONJE042-CAFE-S', 420, 'CAFE', 'S', '2026-03-23 16:23:17.920432+00', '2026-03-23 16:23:17.920432+00', NULL, 11.68, 0, 12, 140.16, 'b1000000-0000-0000-0000-000000000011'),
	('34ead985-9f71-43f5-a212-51ad0043a27f', 'c4ecc167-93b0-4639-8ac1-af35599deaea', 'CONJE042-CAFE-M', 420, 'CAFE', 'M', '2026-03-23 16:23:17.920432+00', '2026-03-23 16:23:17.920432+00', NULL, 11.68, 0, 12, 140.16, 'b1000000-0000-0000-0000-000000000011'),
	('241a90c4-c2ef-4321-8ad4-ad5a24d90a6c', 'bde8d8ea-7a79-4f17-99e0-2f083a8ef83d', 'CONJBEX9-GUINDO-M', 420, 'GUINDO', 'M', '2026-03-24 23:16:49.657714+00', '2026-03-24 23:16:49.657714+00', NULL, 11, 0, 16, 176, 'b1000000-0000-0000-0000-000000000018'),
	('4f2a021a-5052-440d-b590-22422c2783d7', 'e2fc25ad-0d8f-4ef4-956b-0fd96499a50f', 'VESYCKG-CELESTE-M', 220, 'CELESTE', 'M', '2026-03-25 01:26:24.327614+00', '2026-03-27 12:59:17.367203+00', NULL, 7.12, 0.30, 16, 118.72, 'b1000000-0000-0000-0000-000000000014'),
	('e9cf68a9-6ec1-4242-b618-7ca8b9c12c1e', '05b2225b-0e3e-4262-a9eb-60b12098f9a8', 'VESZO5T-AZUL-S', 150, 'AZUL', 'S', '2026-03-25 01:26:24.343577+00', '2026-03-27 12:59:17.367203+00', NULL, 7, 0.30, 16, 116.80, 'b1000000-0000-0000-0000-000000000004'),
	('01732658-7f88-44b2-b47d-c68e8875dda6', 'bc5d4d96-1f2b-45cc-ab7f-254438caa869', 'VES6HOF-PRINT-S', 150, 'PRINT', 'S', '2026-03-25 01:26:24.355751+00', '2026-03-27 12:59:17.367203+00', NULL, 4.71, 0.30, 16, 80.16, 'b1000000-0000-0000-0000-000000000026'),
	('497c0c42-703f-4610-ab24-61248951f390', 'b2e8058e-7f17-4c45-a484-fe0dd3d13904', 'VES81RO-PRINT-S', 250, 'PRINT', 'S', '2026-03-25 01:26:24.376243+00', '2026-03-27 12:59:17.367203+00', NULL, 7.86, 0.30, 16, 130.56, 'b1000000-0000-0000-0000-000000000026'),
	('ccef7347-a0cb-409e-801f-de26537586ea', '278d5489-41f1-43e4-af9d-ea32f6cc3f98', 'CONJWXDZ-BEIGE-S', 320, 'BEIGE', 'S', '2026-03-23 15:03:22.61397+00', '2026-03-23 15:03:27.736345+00', NULL, 8.99, 3.05, 12, 144.48, 'b1000000-0000-0000-0000-000000000012'),
	('185ac2d3-e2d0-4b3a-a911-8f7ec76e7afd', '07a86a16-0c55-48f4-9625-dc3ca0b610c3', 'CONJIDGJ-GUINDO-S', 330, 'GUINDO', 'S', '2026-03-23 15:03:22.66657+00', '2026-03-23 15:03:27.736345+00', NULL, 11.95, 3.05, 12, 180.00, 'b1000000-0000-0000-0000-000000000018'),
	('c7b46a6a-cf16-4b11-bf31-6bb7838eb891', 'a6b682bd-2667-4061-b93e-2646bf0d9660', 'BLU3E0E-BEIGE-S', 180, 'BEIGE', 'S', '2026-03-25 21:02:51.563142+00', '2026-03-29 21:02:42.399274+00', NULL, 6.75, 0.32, 16, 113.12, 'b1000000-0000-0000-0000-000000000012'),
	('9955f0b1-cc00-4abb-8390-9d0e7f9255e4', 'a6b682bd-2667-4061-b93e-2646bf0d9660', 'BLU3E0E-BEIGE-M', 180, 'BEIGE', 'M', '2026-03-25 21:02:51.563142+00', '2026-03-29 21:02:42.399274+00', NULL, 6.75, 0.32, 16, 113.12, 'b1000000-0000-0000-0000-000000000012'),
	('bb7d7dd2-3942-4723-8df8-a9efcbd91ba1', '36cb6135-d143-41a0-a146-f756462b0f3b', 'BLUJHFS-AMARILLO-S', 180, 'AMARILLO', 'S', '2026-03-25 21:02:51.820194+00', '2026-03-29 21:02:42.399274+00', NULL, 5.17, 0.32, 16, 87.84, 'b1000000-0000-0000-0000-000000000006'),
	('98666afb-4e09-4206-8ea7-69d8345f25b3', 'a7f358ad-0ed5-47dd-95b5-87d5abe140b7', 'BLUHBDO-BEIGE-M', 180, 'BEIGE', 'M', '2026-03-25 21:02:51.983653+00', '2026-03-29 21:02:42.399274+00', NULL, 6.31, 0.32, 16, 106.08, 'b1000000-0000-0000-0000-000000000012'),
	('cf9c484d-4848-4c19-8d21-4ba284205f5d', 'a7f358ad-0ed5-47dd-95b5-87d5abe140b7', 'BLUHBDO-NEGRO-S', 180, 'NEGRO', 'S', '2026-03-25 21:02:51.983653+00', '2026-03-29 21:02:42.399274+00', NULL, 7.34, 0.32, 16, 122.56, 'b1000000-0000-0000-0000-000000000001'),
	('d9679a92-054b-435f-8628-26405ec015af', 'a7f358ad-0ed5-47dd-95b5-87d5abe140b7', 'BLUHBDO-NEGRO-M', 180, 'NEGRO', 'M', '2026-03-25 21:02:51.983653+00', '2026-03-29 21:02:42.399274+00', NULL, 7.34, 0.32, 16, 122.56, 'b1000000-0000-0000-0000-000000000001'),
	('48c23d49-0a2d-4cb8-a33d-65afcc145d10', 'a7f358ad-0ed5-47dd-95b5-87d5abe140b7', 'BLUHBDO-NEGRO-L', 180, 'NEGRO', 'L', '2026-03-25 21:02:51.983653+00', '2026-03-29 21:02:42.399274+00', NULL, 7.34, 0.32, 16, 122.56, 'b1000000-0000-0000-0000-000000000001'),
	('8ea9b39e-9f87-4ca7-a378-f1fc7b4dad38', '5215b816-9c08-4988-a393-b914a78090e3', 'CONJ0TDC-BEIGE-S', 300, 'BEIGE', 'S', '2026-03-24 23:10:44.118849+00', '2026-03-29 23:12:41.010521+00', NULL, 9.89, 25.00, 12, 418.68, 'b1000000-0000-0000-0000-000000000012'),
	('ba78ff8e-d801-4a7a-bdf1-953bb8ff9937', 'eeb97de3-45b5-4000-825b-edd6650e9a59', 'CONJI7ZT-ROSA-S', 250, 'ROSA', 'S', '2026-03-24 23:10:44.190535+00', '2026-03-29 23:12:41.010521+00', NULL, 8, 25.00, 12, 396.00, 'b1000000-0000-0000-0000-000000000007'),
	('5df8dc91-66b2-4341-8838-e69867bf54cf', 'eeb97de3-45b5-4000-825b-edd6650e9a59', 'CONJI7ZT-ROSA-M', 250, 'ROSA', 'M', '2026-03-24 23:10:44.190535+00', '2026-03-29 23:12:41.010521+00', NULL, 8, 25.00, 12, 396.00, 'b1000000-0000-0000-0000-000000000007'),
	('6b64c6d1-e86b-4938-ac42-b7a59a738d2e', '1b96f6b1-063c-4934-9ee9-658fb230a470', 'CONJCXVL-NEGRO-M', 300, 'NEGRO', 'M', '2026-03-24 23:10:44.252446+00', '2026-03-29 23:12:41.010521+00', NULL, 5.94, 25.00, 12, 371.28, 'b1000000-0000-0000-0000-000000000001'),
	('8da77b84-96c6-42cb-b063-a84fb549d65d', 'c005138e-bc89-4f17-b344-96508259b494', 'CONJFULO-BLANCO-M', 320, 'BLANCO', 'M', '2026-03-23 15:03:23.117707+00', '2026-03-23 15:03:27.736345+00', NULL, 10.54, 3.05, 12, 163.08, 'b1000000-0000-0000-0000-000000000002'),
	('3285a888-8c6c-4a1b-a0ee-227d5857b65e', 'd078f158-a24b-4beb-896f-0a15f94677bc', 'CONJZ5OB-BLANCO-S', 320, 'BLANCO', 'S', '2026-03-23 15:03:23.182849+00', '2026-03-23 15:03:27.736345+00', NULL, 9.4, 3.05, 12, 149.40, 'b1000000-0000-0000-0000-000000000002'),
	('be879cec-ae02-422a-a50d-3b58a729c0fc', 'd078f158-a24b-4beb-896f-0a15f94677bc', 'CONJZ5OB-BLANCO-M', 320, 'BLANCO', 'M', '2026-03-23 15:03:23.182849+00', '2026-03-23 15:03:27.736345+00', NULL, 9.4, 3.05, 12, 149.40, 'b1000000-0000-0000-0000-000000000002'),
	('d3f3facc-77f0-46e3-8e9a-83be54ee7310', '86b5087b-2a66-4896-b3ca-c4a1b61e16fa', 'VESBAJ8-NEGRO-S', 300, 'NEGRO', 'S', '2026-03-23 16:43:27.266035+00', '2026-03-23 16:43:49.152233+00', NULL, 7.69, 14.29, 12, 263.76, 'b1000000-0000-0000-0000-000000000001'),
	('7c9adfd3-4a0d-4ac3-8acd-d2dca09e07a3', '86b5087b-2a66-4896-b3ca-c4a1b61e16fa', 'VESBAJ8-NEGRO-M', 300, 'NEGRO', 'M', '2026-03-23 16:43:27.266035+00', '2026-03-23 16:43:49.152233+00', NULL, 7.69, 14.29, 12, 263.76, 'b1000000-0000-0000-0000-000000000001'),
	('6f205bcd-8c32-4d7a-af98-731270171883', '86b5087b-2a66-4896-b3ca-c4a1b61e16fa', 'VESBAJ8-BEIGE-S', 300, 'BEIGE', 'S', '2026-03-23 16:43:27.266035+00', '2026-03-23 16:43:49.152233+00', NULL, 7.69, 14.29, 12, 263.76, 'b1000000-0000-0000-0000-000000000012'),
	('9ec2620d-33fb-4d8b-b2ed-d4de018b89cf', '86b5087b-2a66-4896-b3ca-c4a1b61e16fa', 'VESBAJ8-BEIGE-M', 300, 'BEIGE', 'M', '2026-03-23 16:43:27.266035+00', '2026-03-23 16:43:49.152233+00', NULL, 7.69, 14.29, 12, 263.76, 'b1000000-0000-0000-0000-000000000012'),
	('1b673074-2a34-4c95-84e4-7e051651fb67', '560e10d2-0f70-4e78-a752-2733bf8c86dd', 'VESXSYH-BEIGE-M', 300, 'BEIGE', 'M', '2026-03-23 16:43:27.374687+00', '2026-03-23 16:43:49.152233+00', NULL, 9.11, 14.29, 12, 280.80, 'b1000000-0000-0000-0000-000000000012'),
	('5fc297b5-9369-41d1-89e1-9382b08f01e3', 'a7bd5f0b-ba18-41bb-875a-41d3f046e2a8', 'CONJ3Z12-BLANCO-S', 400, 'BLANCO', 'S', '2026-03-24 23:16:49.512005+00', '2026-03-24 23:16:49.512005+00', NULL, 8.44, 0, 16, 135.04, 'b1000000-0000-0000-0000-000000000002'),
	('865f9ca1-d783-4d9e-960a-c1f321fe09c5', 'f6e42d9e-f674-4e77-8f54-d056f2522ddc', 'CONJ8400-BEIGE-M', 400, 'BEIGE', 'M', '2026-03-24 23:16:49.539705+00', '2026-03-24 23:16:49.539705+00', NULL, 5.9, 0, 16, 94.4, 'b1000000-0000-0000-0000-000000000012'),
	('c5b11e8c-03e0-408d-b9ca-962a57a6a2b1', 'f6e42d9e-f674-4e77-8f54-d056f2522ddc', 'CONJ8400-GUINDO-M', 400, 'GUINDO', 'M', '2026-03-24 23:16:49.539705+00', '2026-03-24 23:16:49.539705+00', NULL, 5.9, 0, 16, 94.4, 'b1000000-0000-0000-0000-000000000018'),
	('4cb20686-25bb-4a8c-aacc-fc73dd73a5c0', 'f6e42d9e-f674-4e77-8f54-d056f2522ddc', 'CONJ8400-NEGRO-S', 400, 'NEGRO', 'S', '2026-03-24 23:16:49.539705+00', '2026-03-24 23:16:49.539705+00', NULL, 6.27, 0, 16, 100.32, 'b1000000-0000-0000-0000-000000000001'),
	('7cbb2fde-98d5-4083-8e6a-daa75aaa5822', '030d75e7-d5c9-4cbe-9f7a-b35c5b94379e', 'CONJYNHF-BEIGE-S', 400, 'BEIGE', 'S', '2026-03-24 23:16:49.566018+00', '2026-03-24 23:16:49.566018+00', NULL, 7.25, 0, 16, 116, 'b1000000-0000-0000-0000-000000000012'),
	('40d723f5-2e10-4916-90eb-167d05485875', '33350678-cc3c-4ac8-84bc-a1ea686d4bf1', 'CONJMPW5-BEIGE-S', 420, 'BEIGE', 'S', '2026-03-24 23:16:49.597094+00', '2026-03-24 23:16:49.597094+00', NULL, 12, 0, 16, 192, 'b1000000-0000-0000-0000-000000000012'),
	('425e26c1-9898-4860-b61b-759c20b92df5', '02d969ad-bf73-4d43-8a47-f9458d38e86a', 'CONJL7TP-FUCSIA-M', 400, 'FUCSIA', 'M', '2026-03-24 23:16:49.627671+00', '2026-03-24 23:16:49.627671+00', NULL, 8.29, 0, 16, 132.64, 'b1000000-0000-0000-0000-000000000015'),
	('85b7546c-23d6-4c01-b1bd-b5fb6557e910', 'ce32d964-94dd-4ebe-90d7-e4c0ba22808e', 'CONJZQA0-NEGRO-S', 400, 'NEGRO', 'S', '2026-03-24 23:16:49.720919+00', '2026-03-24 23:16:49.720919+00', NULL, 7.25, 0, 16, 116, 'b1000000-0000-0000-0000-000000000001'),
	('071258a3-47d5-4bb4-ad1d-d8ad7027a7f2', '8e715dd9-bd0e-4a66-9459-21dcf0d134a9', 'CONJW7MT-AMARILLO-S', 350, 'AMARILLO', 'S', '2026-03-24 23:16:49.748162+00', '2026-03-24 23:16:49.748162+00', NULL, 7.4, 0, 16, 118.4, 'b1000000-0000-0000-0000-000000000006'),
	('73320904-3eb9-475d-b6a0-a295ad268e9f', '8e715dd9-bd0e-4a66-9459-21dcf0d134a9', 'CONJW7MT-AMARILLO-M', 350, 'AMARILLO', 'M', '2026-03-24 23:16:49.748162+00', '2026-03-24 23:16:49.748162+00', NULL, 7.4, 0, 16, 118.4, 'b1000000-0000-0000-0000-000000000006'),
	('2aea8d8b-4f39-484f-9165-7079d790dfaa', 'b03d42e4-c146-44d2-a747-8d64cf8c5d08', 'VESRVA7-BLANCO-S', 200, 'BLANCO', 'S', '2026-03-24 23:41:44.522627+00', '2026-03-24 23:41:44.522627+00', NULL, 5.87, 0, 16, 93.92, 'b1000000-0000-0000-0000-000000000002'),
	('9e739f09-1e36-4240-880f-d7d1940e1101', 'b5c7a7d6-9657-4d58-9a12-6c7a904175bf', 'VESPHJ3-BLANCO-S', 150, 'BLANCO', 'S', '2026-03-24 23:41:44.576088+00', '2026-03-24 23:41:44.576088+00', NULL, 3.5, 0, 16, 56, 'b1000000-0000-0000-0000-000000000002'),
	('a44f76e5-a3f2-421a-9afd-df0e506bd287', '1c0ef5f6-d90b-42dc-ac89-e463b03946b8', 'VES0V3K-BEIGE-S', 150, 'BEIGE', 'S', '2026-03-24 23:41:44.615467+00', '2026-03-24 23:41:44.615467+00', NULL, 2.93, 0, 16, 46.88, 'b1000000-0000-0000-0000-000000000012'),
	('627314d2-896a-40a7-a23c-7940bd2f8881', '1c0ef5f6-d90b-42dc-ac89-e463b03946b8', 'VES0V3K-BEIGE-M', 150, 'BEIGE', 'M', '2026-03-24 23:41:44.615467+00', '2026-03-24 23:41:44.615467+00', NULL, 2.93, 0, 16, 46.88, 'b1000000-0000-0000-0000-000000000012'),
	('5024248e-6458-4616-938b-0c5439456e5c', '1c0ef5f6-d90b-42dc-ac89-e463b03946b8', 'VES0V3K-BEIGE-L', 150, 'BEIGE', 'L', '2026-03-24 23:41:44.615467+00', '2026-03-24 23:41:44.615467+00', NULL, 2.93, 0, 16, 46.88, 'b1000000-0000-0000-0000-000000000012'),
	('deecd9ab-3f00-43de-bc70-299d536b08d3', '1c0ef5f6-d90b-42dc-ac89-e463b03946b8', 'VES0V3K-ROJO-M', 150, 'ROJO', 'M', '2026-03-24 23:41:44.615467+00', '2026-03-24 23:41:44.615467+00', NULL, 3.91, 0, 16, 62.56, 'b1000000-0000-0000-0000-000000000003'),
	('e9d5d224-12b5-429a-98c7-008161d3d775', '1c0ef5f6-d90b-42dc-ac89-e463b03946b8', 'VES0V3K-ROJO-L', 150, 'ROJO', 'L', '2026-03-24 23:41:44.615467+00', '2026-03-24 23:41:44.615467+00', NULL, 3.91, 0, 16, 62.56, 'b1000000-0000-0000-0000-000000000003'),
	('09ca3bb3-21e3-4f91-b503-9b071b1ba4e6', 'be0691f6-84b5-4c37-b2b5-c0be543ba1f1', 'VES47ZC-ROJO-M', 220, 'ROJO', 'M', '2026-03-24 23:41:44.658113+00', '2026-03-24 23:41:44.658113+00', NULL, 7.7, 0, 16, 123.2, 'b1000000-0000-0000-0000-000000000003'),
	('3ae0f116-41dd-4d38-a4d4-bf964bbe29a6', '608c072c-0822-485d-9223-e9c2e0ad0774', 'VES3HVP-AZUL-S', 80, 'AZUL', 'S', '2026-03-24 23:41:44.702989+00', '2026-03-24 23:41:44.702989+00', NULL, 5, 0, 16, 80, 'b1000000-0000-0000-0000-000000000004'),
	('b6abce06-9cca-439a-b592-a8d0d99e3005', '69e2af2f-8f40-421a-8b25-d3cf39d9d16a', 'VESHLQT-NEGRO-S', 150, 'NEGRO', 'S', '2026-03-24 23:41:44.744873+00', '2026-03-24 23:41:44.744873+00', NULL, 6.81, 0, 16, 108.96, 'b1000000-0000-0000-0000-000000000001'),
	('cfcfbb92-df7d-4335-9549-fd67660d075b', '6cf55cc1-4ab0-47fe-a05e-c3779b83f26f', 'VES0DSM-NEGRO-S', 150, 'NEGRO', 'S', '2026-03-24 23:41:44.768032+00', '2026-03-24 23:41:44.768032+00', NULL, 7.67, 0, 16, 122.72, 'b1000000-0000-0000-0000-000000000001'),
	('e0f74ad0-838c-4430-b5a9-594a7b663318', '58ea4b06-5da3-482b-9d47-b2f808a4e0d2', 'VES40E2-BLANCO-S', 200, 'BLANCO', 'S', '2026-03-25 01:26:24.128666+00', '2026-03-27 12:59:17.367203+00', NULL, 9.01, 0.30, 16, 148.96, 'b1000000-0000-0000-0000-000000000002'),
	('040731ff-447c-4fbc-8aeb-4055487f17f4', 'bfda8906-e1d2-483c-8638-29e17cd6e4a5', 'VES0QUS-BLANCO-S', 200, 'BLANCO', 'S', '2026-03-25 01:26:24.15187+00', '2026-03-27 12:59:17.367203+00', NULL, 9.89, 0.30, 16, 163.04, 'b1000000-0000-0000-0000-000000000002'),
	('417f9b96-9008-4587-97ba-1845609e7842', '1517ccbc-b35a-4e02-9a59-de229c761674', 'VESPT99-BLANCO-S', 150, 'BLANCO', 'S', '2026-03-25 01:26:24.168593+00', '2026-03-27 12:59:17.367203+00', NULL, 7, 0.30, 16, 116.80, 'b1000000-0000-0000-0000-000000000002'),
	('4f88cda0-1c74-4a65-b5c8-4ed8c06881f6', '1517ccbc-b35a-4e02-9a59-de229c761674', 'VESPT99-BLANCO-M', 150, 'BLANCO', 'M', '2026-03-25 01:26:24.168593+00', '2026-03-27 12:59:17.367203+00', NULL, 7, 0.30, 16, 116.80, 'b1000000-0000-0000-0000-000000000002'),
	('ae875384-e917-4bf2-8390-ca7ce0287032', 'c27558bd-ffbd-4a7d-bb4f-6c430cb0b23f', 'VESWW50-BLANCO-S', 200, 'BLANCO', 'S', '2026-03-25 01:26:24.183835+00', '2026-03-27 12:59:17.367203+00', NULL, 8.95, 0.30, 16, 148.00, 'b1000000-0000-0000-0000-000000000002'),
	('5b96f333-18eb-43d5-a448-7781c2f1a53f', 'bd506174-9b1a-4e93-88c7-d3a7510a8c0a', 'VESZWG0-CELESTE-S', 150, 'CELESTE', 'S', '2026-03-25 01:26:24.191963+00', '2026-03-27 12:59:17.367203+00', NULL, 5, 0.30, 16, 84.80, 'b1000000-0000-0000-0000-000000000014'),
	('6bb1348b-d8ab-4c3b-8479-db8978c5cdb6', 'c801dcde-a6d5-4a9c-b639-6cf2bf85eb2e', 'VESO1XK-CELESTE-M', 250, 'CELESTE', 'M', '2026-03-25 01:26:24.201366+00', '2026-03-27 12:59:17.367203+00', NULL, 8.02, 0.30, 16, 133.12, 'b1000000-0000-0000-0000-000000000014'),
	('6b810cb5-7318-4015-a5bd-1286c398c91b', '07a86a16-0c55-48f4-9625-dc3ca0b610c3', 'CONJIDGJ-BEIGE-S', 330, 'BEIGE', 'S', '2026-03-23 15:03:22.66657+00', '2026-03-23 15:03:27.736345+00', NULL, 11.38, 3.05, 12, 173.16, 'b1000000-0000-0000-0000-000000000012'),
	('e9aa004d-189b-48e2-8fda-4c6e59fa1c0b', '07a86a16-0c55-48f4-9625-dc3ca0b610c3', 'CONJIDGJ-BEIGE-M', 330, 'BEIGE', 'M', '2026-03-23 15:03:22.66657+00', '2026-03-23 15:03:27.736345+00', NULL, 11.38, 3.05, 12, 173.16, 'b1000000-0000-0000-0000-000000000012'),
	('60310dba-d89a-45ff-8548-439e5e4e352f', '07a86a16-0c55-48f4-9625-dc3ca0b610c3', 'CONJIDGJ-GUINDO-M', 330, 'GUINDO', 'M', '2026-03-23 15:03:22.66657+00', '2026-03-23 15:03:27.736345+00', NULL, 11.95, 3.05, 12, 180.00, 'b1000000-0000-0000-0000-000000000018'),
	('7eb81e6f-b178-4eab-91da-3b238c3d78a2', 'bd1adaaf-b8d0-4284-8c8a-eb6986969895', 'CONJVLVD-NEGRO-S', 320, 'NEGRO', 'S', '2026-03-23 15:03:22.706586+00', '2026-03-23 15:03:27.736345+00', NULL, 10.47, 3.05, 12, 162.24, 'b1000000-0000-0000-0000-000000000001'),
	('e5b4918e-05d8-4b5d-8b9f-2f4f7d91ade6', 'bd1adaaf-b8d0-4284-8c8a-eb6986969895', 'CONJVLVD-NEGRO-M', 320, 'NEGRO', 'M', '2026-03-23 15:03:22.706586+00', '2026-03-23 15:03:27.736345+00', NULL, 10.47, 3.05, 12, 162.24, 'b1000000-0000-0000-0000-000000000001'),
	('1959c594-90c0-4820-ab70-42d42ddec8cf', 'bd1adaaf-b8d0-4284-8c8a-eb6986969895', 'CONJVLVD-NEGRO-L', 320, 'NEGRO', 'L', '2026-03-23 15:03:22.706586+00', '2026-03-23 15:03:27.736345+00', NULL, 10.47, 3.05, 12, 162.24, 'b1000000-0000-0000-0000-000000000001'),
	('651212d2-2686-49e0-8d97-ab94010e7ac2', 'bd1adaaf-b8d0-4284-8c8a-eb6986969895', 'CONJVLVD-BEIGE-S', 320, 'BEIGE', 'S', '2026-03-23 15:03:22.706586+00', '2026-03-23 15:03:27.736345+00', NULL, 9.58, 3.05, 12, 151.56, 'b1000000-0000-0000-0000-000000000012'),
	('07ab3375-b54e-486a-90d5-42cc0a4d6df6', 'bd1adaaf-b8d0-4284-8c8a-eb6986969895', 'CONJVLVD-BEIGE-M', 320, 'BEIGE', 'M', '2026-03-23 15:03:22.706586+00', '2026-03-23 15:03:27.736345+00', NULL, 9.58, 3.05, 12, 151.56, 'b1000000-0000-0000-0000-000000000012'),
	('91746f67-0c4b-4e22-a2e1-4230671ce228', 'bd1adaaf-b8d0-4284-8c8a-eb6986969895', 'CONJVLVD-BEIGE-L', 320, 'BEIGE', 'L', '2026-03-23 15:03:22.706586+00', '2026-03-23 15:03:27.736345+00', NULL, 9.58, 3.05, 12, 151.56, 'b1000000-0000-0000-0000-000000000012'),
	('ed839953-0f0b-4311-ba13-9d0d73e7f668', '4b6efca2-e489-4dc2-9e71-a2a4c57c535d', 'CONJV0NO-CAFE-S', 300, 'CAFE', 'S', '2026-03-23 15:03:22.76229+00', '2026-03-23 15:03:27.736345+00', NULL, 6.25, 3.05, 12, 111.60, 'b1000000-0000-0000-0000-000000000011'),
	('19872cdc-821e-44fb-8abd-e20148d201cb', '4b6efca2-e489-4dc2-9e71-a2a4c57c535d', 'CONJV0NO-CAFE-M', 300, 'CAFE', 'M', '2026-03-23 15:03:22.76229+00', '2026-03-23 15:03:27.736345+00', NULL, 6.25, 3.05, 12, 111.60, 'b1000000-0000-0000-0000-000000000011'),
	('861af664-c7fc-4f35-bbe9-43d4bd5ebb69', '4b6efca2-e489-4dc2-9e71-a2a4c57c535d', 'CONJV0NO-BEIGE-S', 300, 'BEIGE', 'S', '2026-03-23 15:03:22.76229+00', '2026-03-23 15:03:27.736345+00', NULL, 7.5, 3.05, 12, 126.60, 'b1000000-0000-0000-0000-000000000012'),
	('aabb3b7e-f7de-48a3-997f-50a62c84b43a', '4b6efca2-e489-4dc2-9e71-a2a4c57c535d', 'CONJV0NO-BEIGE-M', 300, 'BEIGE', 'M', '2026-03-23 15:03:22.76229+00', '2026-03-23 15:03:27.736345+00', NULL, 7.85, 3.05, 12, 130.80, 'b1000000-0000-0000-0000-000000000012'),
	('75b5b2a3-1dd5-4b17-989e-7e8edfd2d40a', '4b6efca2-e489-4dc2-9e71-a2a4c57c535d', 'CONJV0NO-BEIGE-L', 300, 'BEIGE', 'L', '2026-03-23 15:03:22.76229+00', '2026-03-23 15:03:27.736345+00', NULL, 7.85, 3.05, 12, 130.80, 'b1000000-0000-0000-0000-000000000012'),
	('eb39f9bd-254f-4f7d-87d3-3b6d611542ee', '4b6efca2-e489-4dc2-9e71-a2a4c57c535d', 'CONJV0NO-CAFE-L', 300, 'CAFE', 'L', '2026-03-23 15:03:22.76229+00', '2026-03-23 15:03:27.736345+00', NULL, 6.26, 3.05, 12, 111.72, 'b1000000-0000-0000-0000-000000000011'),
	('b849ee7b-8d0d-4c99-a287-153dd265763b', '50f79f21-25a2-4cd1-a36b-4c21a54983cb', 'CONJ68BM-BEIGE-M', 320, 'BEIGE', 'M', '2026-03-23 15:03:22.814764+00', '2026-03-23 15:03:27.736345+00', NULL, 9.97, 3.05, 12, 156.24, 'b1000000-0000-0000-0000-000000000012'),
	('11dafbad-2647-46d1-a5cc-513fb096629f', '50f79f21-25a2-4cd1-a36b-4c21a54983cb', 'CONJ68BM-BEIGE-S', 320, 'BEIGE', 'S', '2026-03-23 15:03:22.814764+00', '2026-03-23 15:03:27.736345+00', NULL, 9.97, 3.05, 12, 156.24, 'b1000000-0000-0000-0000-000000000012'),
	('e49c8e23-8a3a-42a2-924c-0c81b12ad944', '637037fd-bf9b-4da0-a111-c05781e33cdb', 'CONJFEVH-BEIGE-S', 320, 'BEIGE', 'S', '2026-03-23 15:03:22.853535+00', '2026-03-23 15:03:27.736345+00', NULL, 9.89, 3.05, 12, 155.28, 'b1000000-0000-0000-0000-000000000012'),
	('fdda11af-8a47-4b7d-873d-d1f1d7b4ce5f', '513ff3b4-b7af-4d74-80e6-d95093d7e691', 'CONJQNP0-BEIGE-S', 320, 'BEIGE', 'S', '2026-03-23 15:03:22.875412+00', '2026-03-23 15:03:27.736345+00', NULL, 10.05, 3.05, 12, 157.20, 'b1000000-0000-0000-0000-000000000012'),
	('82a567d1-b597-4a14-9512-d4d339d1a097', '513ff3b4-b7af-4d74-80e6-d95093d7e691', 'CONJQNP0-BEIGE-M', 320, 'BEIGE', 'M', '2026-03-23 15:03:22.875412+00', '2026-03-23 15:03:27.736345+00', NULL, 10.05, 3.05, 12, 157.20, 'b1000000-0000-0000-0000-000000000012'),
	('038bb8f6-2b56-473b-bf96-de734a057b77', '717a9d23-4fe7-4475-ac8c-c6bee4e379de', 'CONJEG8L-BEIGE-S', 300, 'BEIGE', 'S', '2026-03-23 15:03:22.891287+00', '2026-03-23 15:03:27.736345+00', NULL, 9.11, 3.05, 12, 145.92, 'b1000000-0000-0000-0000-000000000012'),
	('5907c6dd-85d7-48f9-bf32-104026979c4d', '717a9d23-4fe7-4475-ac8c-c6bee4e379de', 'CONJEG8L-BEIGE-M', 300, 'BEIGE', 'M', '2026-03-23 15:03:22.891287+00', '2026-03-23 15:03:27.736345+00', NULL, 9.11, 3.05, 12, 145.92, 'b1000000-0000-0000-0000-000000000012'),
	('3ded1a86-0738-49bb-b6a5-cd45e3b96546', '86418257-0082-43cc-9577-c05aaa08a4d5', 'CONJ00M2-AZUL-S', 300, 'AZUL', 'S', '2026-03-23 15:03:22.913144+00', '2026-03-23 15:03:27.736345+00', NULL, 6.51, 3.05, 12, 114.72, 'b1000000-0000-0000-0000-000000000004'),
	('88c349ee-9228-4a47-b1db-4977527dcb76', '86418257-0082-43cc-9577-c05aaa08a4d5', 'CONJ00M2-NEGRO-S', 300, 'NEGRO', 'S', '2026-03-23 15:03:22.913144+00', '2026-03-23 15:03:27.736345+00', NULL, 6.33, 3.05, 12, 112.56, 'b1000000-0000-0000-0000-000000000001'),
	('26ee8fb9-3e28-47be-a3c7-dfad5582d6e0', '86418257-0082-43cc-9577-c05aaa08a4d5', 'CONJ00M2-NEGRO-M', 300, 'NEGRO', 'M', '2026-03-23 15:03:22.913144+00', '2026-03-23 15:03:27.736345+00', NULL, 6.33, 3.05, 12, 112.56, 'b1000000-0000-0000-0000-000000000001'),
	('604331e2-9a79-4ca5-9557-fe76b7fbf513', '60ae4e00-2e40-4991-831b-76832b5663c0', 'CONJ3T3H-CREMA-S', 300, 'CREMA', 'S', '2026-03-23 15:03:22.930048+00', '2026-03-23 15:03:27.736345+00', NULL, 7.61, 3.05, 12, 127.92, 'b1000000-0000-0000-0000-000000000020'),
	('4885074e-17a6-4a19-af89-4ee652a4b442', '60ae4e00-2e40-4991-831b-76832b5663c0', 'CONJ3T3H-CREMA-M', 300, 'CREMA', 'M', '2026-03-23 15:03:22.930048+00', '2026-03-23 15:03:27.736345+00', NULL, 7.42, 3.05, 12, 125.64, 'b1000000-0000-0000-0000-000000000020'),
	('91cac661-cc91-4ef7-b969-088e054d088d', 'd4dda050-dd77-4501-847a-4cc1f8bedb5f', 'CONJEZQ6-BEIGE-S', 300, 'BEIGE', 'S', '2026-03-23 15:03:22.944636+00', '2026-03-23 15:03:27.736345+00', NULL, 8.12, 3.05, 12, 134.04, 'b1000000-0000-0000-0000-000000000012'),
	('66eafb1e-9459-43c3-8311-c6e721b8311f', 'd4dda050-dd77-4501-847a-4cc1f8bedb5f', 'CONJEZQ6-BEIGE-M', 300, 'BEIGE', 'M', '2026-03-23 15:03:22.944636+00', '2026-03-23 15:03:27.736345+00', NULL, 8.12, 3.05, 12, 134.04, 'b1000000-0000-0000-0000-000000000012'),
	('78e83e7a-b8be-4b36-a31d-4ddba1b617f8', 'ccaf5e0d-f440-43fa-b0ca-788189e14ed0', 'CONJDEZ9-NEGRO-S', 280, 'NEGRO', 'S', '2026-03-23 15:03:22.969169+00', '2026-03-23 15:03:27.736345+00', NULL, 5.56, 3.05, 12, 103.32, 'b1000000-0000-0000-0000-000000000001'),
	('5394f1de-9a9c-46d5-9262-c23659e86fa0', '2856ef1a-144d-4e28-91f1-deefb439421e', 'CONJ0DZN-BEIGE-S', 300, 'BEIGE', 'S', '2026-03-23 15:03:22.980227+00', '2026-03-23 15:03:27.736345+00', NULL, 6.27, 3.05, 12, 111.84, 'b1000000-0000-0000-0000-000000000012'),
	('e402c29f-b287-479b-bc54-50fcbf8a4d1b', '2856ef1a-144d-4e28-91f1-deefb439421e', 'CONJ0DZN-BEIGE-M', 300, 'BEIGE', 'M', '2026-03-23 15:03:22.980227+00', '2026-03-23 15:03:27.736345+00', NULL, 6.27, 3.05, 12, 111.84, 'b1000000-0000-0000-0000-000000000012'),
	('cc6a73e8-7fe0-4539-800c-8ffbd71d0de9', 'd1006065-af10-4db4-ae09-6dcedd8f62e6', 'CONJIV0G-BEIGE-M', 320, 'BEIGE', 'M', '2026-03-23 15:03:22.991541+00', '2026-03-23 15:03:27.736345+00', NULL, 11.14, 3.05, 12, 170.28, 'b1000000-0000-0000-0000-000000000012'),
	('8cc3ee29-6faa-4a7c-9260-44e0a5cc62d5', 'f967145b-5d9a-482a-b422-b852a0f00c12', 'CONJYCL6-CREMA-S', 300, 'CREMA', 'S', '2026-03-23 15:03:23.003241+00', '2026-03-23 15:03:27.736345+00', NULL, 8.69, 3.05, 12, 140.88, 'b1000000-0000-0000-0000-000000000020'),
	('2c46d675-0513-4b00-9f61-7d9a8a414231', 'f967145b-5d9a-482a-b422-b852a0f00c12', 'CONJYCL6-CREMA-M', 300, 'CREMA', 'M', '2026-03-23 15:03:23.003241+00', '2026-03-23 15:03:27.736345+00', NULL, 8.69, 3.05, 12, 140.88, 'b1000000-0000-0000-0000-000000000020'),
	('947a854e-113f-47ac-810c-23df0cabc950', '903ee74c-6036-43eb-a7a7-4fbb8f640b71', 'CONJ7UFP-BEIGE-S', 300, 'BEIGE', 'S', '2026-03-23 15:03:23.013445+00', '2026-03-23 15:03:27.736345+00', NULL, 9.68, 3.05, 12, 152.76, 'b1000000-0000-0000-0000-000000000012'),
	('e269876e-d9ae-451f-87d1-61a49695e1fb', '903ee74c-6036-43eb-a7a7-4fbb8f640b71', 'CONJ7UFP-BEIGE-M', 300, 'BEIGE', 'M', '2026-03-23 15:03:23.013445+00', '2026-03-23 15:03:27.736345+00', NULL, 9.68, 3.05, 12, 152.76, 'b1000000-0000-0000-0000-000000000012'),
	('957c66a2-a23c-474b-88c8-7060d4ea3502', 'd782c33f-60c1-4b3e-beef-0d53864b9d4e', 'CONJGSCN-BEIGE-M', 280, 'BEIGE', 'M', '2026-03-23 15:03:23.027617+00', '2026-03-23 15:03:27.736345+00', NULL, 6.82, 3.05, 12, 118.44, 'b1000000-0000-0000-0000-000000000012'),
	('eeae2a88-9009-421c-84ef-75dc1583ed26', 'd782c33f-60c1-4b3e-beef-0d53864b9d4e', 'CONJGSCN-BEIGE-S', 280, 'BEIGE', 'S', '2026-03-23 15:03:23.027617+00', '2026-03-23 15:03:27.736345+00', NULL, 6.82, 3.05, 12, 118.44, 'b1000000-0000-0000-0000-000000000012'),
	('1c7e38d8-083f-412f-b181-507af0990756', 'ea390152-8c9e-4f85-85ec-4b41d85b0390', 'CONJWPP4-ROSA-S', 300, 'ROSA', 'S', '2026-03-23 15:03:23.042879+00', '2026-03-23 15:03:27.736345+00', NULL, 9.1, 3.05, 12, 145.80, 'b1000000-0000-0000-0000-000000000007'),
	('a495fe62-a092-4161-9826-4b4996f38d50', 'ea390152-8c9e-4f85-85ec-4b41d85b0390', 'CONJWPP4-ROSA-M', 300, 'ROSA', 'M', '2026-03-23 15:03:23.042879+00', '2026-03-23 15:03:27.736345+00', NULL, 9.1, 3.05, 12, 145.80, 'b1000000-0000-0000-0000-000000000007'),
	('b22e91ec-4121-4fbf-838a-f9d21f03943c', '7f946bb5-422f-4c7c-a3a2-c9542374fdf7', 'CONJ72AG-AMARILLO-M', 320, 'AMARILLO', 'M', '2026-03-23 15:03:23.057495+00', '2026-03-23 15:03:27.736345+00', NULL, 10.24, 3.05, 12, 159.48, 'b1000000-0000-0000-0000-000000000006'),
	('758aa6c3-ba55-4ef2-ae09-8601896619ec', '3d44c405-fd2e-4ffe-836b-5ff380f5ab7c', 'CONJC1K5-BEIGE-S', 300, 'BEIGE', 'S', '2026-03-23 15:03:23.073704+00', '2026-03-23 15:03:27.736345+00', NULL, 7.4, 3.05, 12, 125.40, 'b1000000-0000-0000-0000-000000000012'),
	('252d60c2-c0ff-4b06-91f2-7f9ca89dcece', '3d44c405-fd2e-4ffe-836b-5ff380f5ab7c', 'CONJC1K5-BEIGE-M', 300, 'BEIGE', 'M', '2026-03-23 15:03:23.073704+00', '2026-03-23 15:03:27.736345+00', NULL, 7.4, 3.05, 12, 125.40, 'b1000000-0000-0000-0000-000000000012'),
	('ab60cca1-181e-4b53-bb80-ab306dced57b', '07d71348-c8ec-4cce-b15c-f83a34fcab13', 'CONJ4OZP-BLANCO-S', 320, 'BLANCO', 'S', '2026-03-23 15:03:23.101634+00', '2026-03-23 15:03:27.736345+00', NULL, 10.82, 3.05, 12, 166.44, 'b1000000-0000-0000-0000-000000000002'),
	('f310a353-37f8-4de6-beef-977714c72c2e', '07d71348-c8ec-4cce-b15c-f83a34fcab13', 'CONJ4OZP-BLANCO-M', 320, 'BLANCO', 'M', '2026-03-23 15:03:23.101634+00', '2026-03-23 15:03:27.736345+00', NULL, 10.82, 3.05, 12, 166.44, 'b1000000-0000-0000-0000-000000000002'),
	('0cb6d55d-3f5a-4ee7-b9c8-d67940e0d0e5', 'c005138e-bc89-4f17-b344-96508259b494', 'CONJFULO-BLANCO-S', 320, 'BLANCO', 'S', '2026-03-23 15:03:23.117707+00', '2026-03-23 15:03:27.736345+00', NULL, 10.54, 3.05, 12, 163.08, 'b1000000-0000-0000-0000-000000000002'),
	('9ee786a5-5dd4-42b6-a5a3-472a0286817c', '2a5ee692-bf35-42cd-968a-c7c9f8b46cbc', 'CONJ8T4Z-BLANCO-S', 320, 'BLANCO', 'S', '2026-03-23 15:03:23.15681+00', '2026-03-23 15:03:27.736345+00', NULL, 10.54, 3.05, 12, 163.08, 'b1000000-0000-0000-0000-000000000002'),
	('feba33f1-cb71-4849-8150-6b46cae9b4b1', '2a5ee692-bf35-42cd-968a-c7c9f8b46cbc', 'CONJ8T4Z-BLANCO-M', 320, 'BLANCO', 'M', '2026-03-23 15:03:23.15681+00', '2026-03-23 15:03:27.736345+00', NULL, 10.54, 3.05, 12, 163.08, 'b1000000-0000-0000-0000-000000000002'),
	('e4d75502-70c8-49e0-aa0a-67d553ffec67', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'VESK7SC-BEIGE-S', 300, 'BEIGE', 'S', '2026-03-23 16:43:27.322773+00', '2026-03-23 16:43:49.152233+00', NULL, 5.81, 14.29, 12, 241.20, 'b1000000-0000-0000-0000-000000000012'),
	('50be62b9-be59-454d-ac33-9113d6dbc431', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'VESK7SC-AZUL-S', 300, 'AZUL', 'S', '2026-03-23 16:43:27.322773+00', '2026-03-23 16:43:49.152233+00', NULL, 5.57, 14.29, 12, 238.32, 'b1000000-0000-0000-0000-000000000004'),
	('8959bb25-0608-4f72-8288-4e1722ea45c1', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'VESK7SC-AZUL-M', 300, 'AZUL', 'M', '2026-03-23 16:43:27.322773+00', '2026-03-23 16:43:49.152233+00', NULL, 5.57, 14.29, 12, 238.32, 'b1000000-0000-0000-0000-000000000004'),
	('65d471bb-cba4-464a-a26a-06b8aba042d1', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'VESK7SC-CAFE-S', 300, 'CAFE', 'S', '2026-03-23 16:43:27.322773+00', '2026-03-23 16:43:49.152233+00', NULL, 5.64, 14.29, 12, 239.16, 'b1000000-0000-0000-0000-000000000011'),
	('32599bcc-2455-4dce-8260-d917124ff2bf', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'VESK7SC-NEGRO-S', 300, 'NEGRO', 'S', '2026-03-23 16:43:27.322773+00', '2026-03-23 16:43:49.152233+00', NULL, 8.83, 14.29, 12, 277.44, 'b1000000-0000-0000-0000-000000000001'),
	('7aca7a50-b155-48d7-9a7e-daf823401942', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'VESK7SC-NEGRO-M', 300, 'NEGRO', 'M', '2026-03-23 16:43:27.322773+00', '2026-03-23 16:43:49.152233+00', NULL, 8.83, 14.29, 12, 277.44, 'b1000000-0000-0000-0000-000000000001'),
	('77bd181b-98f0-4332-9ac0-33bebb929619', 'b0a43159-e2fc-42d0-98bf-efc333c2c85d', 'VESR4CR-BEIGE-S', 300, 'BEIGE', 'S', '2026-03-23 16:43:27.413781+00', '2026-03-23 16:43:49.152233+00', NULL, 7.25, 14.29, 12, 258.48, 'b1000000-0000-0000-0000-000000000012'),
	('c952c747-32c0-496f-80c8-7d631f349821', 'b0a43159-e2fc-42d0-98bf-efc333c2c85d', 'VESR4CR-BEIGE-M', 300, 'BEIGE', 'M', '2026-03-23 16:43:27.413781+00', '2026-03-23 16:43:49.152233+00', NULL, 7.25, 14.29, 12, 258.48, 'b1000000-0000-0000-0000-000000000012'),
	('589db564-6b7d-4ce8-a642-3f5c44af4068', '3daaf23c-1f24-435e-a4b4-434934fea334', 'CONJ10NE-CREMA-M', 400, 'CREMA', 'M', '2026-03-24 23:16:49.529728+00', '2026-03-24 23:16:49.529728+00', NULL, 5.08, 0, 16, 81.28, 'b1000000-0000-0000-0000-000000000020'),
	('43eca200-5195-4797-82f2-6e5cdab0f7cd', '24d4876b-c420-4e72-af45-f2a6c50c584f', 'CONJ7NVM-BEIGE-S', 400, 'BEIGE', 'S', '2026-03-24 23:16:49.554433+00', '2026-03-24 23:16:49.554433+00', NULL, 7.78, 0, 16, 124.48, 'b1000000-0000-0000-0000-000000000012'),
	('356eb3f8-4a42-487a-858a-9a24e14e944a', 'ebf09b34-4f22-4cf1-8dd1-87776f4e8214', 'CONJ4U65-BEIGE-S', 420, 'BEIGE', 'S', '2026-03-24 23:16:49.581462+00', '2026-03-24 23:16:49.581462+00', NULL, 12.35, 0, 16, 197.6, 'b1000000-0000-0000-0000-000000000012'),
	('3a46d5a8-25ca-48ac-a9b5-e3922db5cb0f', '9386d8d1-77ea-4825-8f67-a4b30992f834', 'CONJFSUC-BEIGE-S', 420, 'BEIGE', 'S', '2026-03-24 23:16:49.607708+00', '2026-03-24 23:16:49.607708+00', NULL, 13.29, 0, 16, 212.64, 'b1000000-0000-0000-0000-000000000012'),
	('d76b0d6a-6f2a-4cba-b987-0c61910a99d7', '3d44c405-fd2e-4ffe-836b-5ff380f5ab7c', 'CONJ8MGD-PLOMO-S', 400, 'PLOMO', 'S', '2026-03-24 23:16:49.706358+00', '2026-03-24 23:16:49.706358+00', NULL, 8.31, 0, 16, 132.96, '61bee13b-ed8c-44de-ba94-c07d9abead58'),
	('42a21b02-856f-4ff8-bb5d-5e55bba37011', 'ebfacfe9-4e7e-45a1-b695-5d347b458877', 'CONJK49T-NEGRO-S', 400, 'NEGRO', 'S', '2026-03-24 23:16:49.736588+00', '2026-03-24 23:16:49.736588+00', NULL, 7.5, 0, 16, 120, 'b1000000-0000-0000-0000-000000000001'),
	('3ea42e89-f6c1-48ab-9f0f-53e6b6df647b', 'ebfacfe9-4e7e-45a1-b695-5d347b458877', 'CONJK49T-NEGRO-M', 400, 'NEGRO', 'M', '2026-03-24 23:16:49.736588+00', '2026-03-24 23:16:49.736588+00', NULL, 7.5, 0, 16, 120, 'b1000000-0000-0000-0000-000000000001'),
	('40a73c09-98d3-44f3-9e94-96aea644fdda', '6265d570-810d-4a7f-9263-eacec7021775', 'VES62TF-BLANCO-S', 200, 'BLANCO', 'S', '2026-03-24 23:41:44.552824+00', '2026-03-24 23:41:44.552824+00', NULL, 6.53, 0, 16, 104.48, 'b1000000-0000-0000-0000-000000000002'),
	('3b435784-b08c-4887-a4ff-898d84a07978', 'ad082938-ad59-431f-a12c-ab4c0e116908', 'VESAWCW-PRINT-S', 80, 'PRINT', 'S', '2026-03-24 23:41:44.597151+00', '2026-03-24 23:41:44.597151+00', NULL, 6, 0, 16, 96, 'b1000000-0000-0000-0000-000000000026'),
	('eedd82ef-0ad2-4db3-ad15-01570099d8d9', '31f28b13-7a66-4186-b019-5a71f951ac5e', 'VESZVG6-ROSA-M', 200, 'ROSA', 'M', '2026-03-24 23:41:44.639501+00', '2026-03-24 23:41:44.639501+00', NULL, 7, 0, 16, 112, 'b1000000-0000-0000-0000-000000000007'),
	('bc5a07ff-be98-447c-92c3-237aa7cd38af', '25ad2f9f-4538-4dc7-a7a6-f49dfae4f170', 'VESY8LJ-CELESTE-S', 200, 'CELESTE', 'S', '2026-03-24 23:41:44.678953+00', '2026-03-24 23:41:44.678953+00', NULL, 4.22, 0, 16, 67.52, 'b1000000-0000-0000-0000-000000000014'),
	('ca6b110e-a3a8-441a-9f90-16724370fde0', '25ad2f9f-4538-4dc7-a7a6-f49dfae4f170', 'VESY8LJ-CELESTE-M', 200, 'CELESTE', 'M', '2026-03-24 23:41:44.678953+00', '2026-03-24 23:41:44.678953+00', NULL, 4.22, 0, 16, 67.52, 'b1000000-0000-0000-0000-000000000014'),
	('91d900a4-d6b2-4173-9e5c-32ed322affff', '25ad2f9f-4538-4dc7-a7a6-f49dfae4f170', 'VESY8LJ-CELESTE-L', 200, 'CELESTE', 'L', '2026-03-24 23:41:44.678953+00', '2026-03-24 23:41:44.678953+00', NULL, 4.22, 0, 16, 67.52, 'b1000000-0000-0000-0000-000000000014'),
	('3e7d1fc5-6bef-4be0-a7bd-7a180a5b3587', '54ab42b2-8575-4726-bbf1-55d2dbe727d8', 'VES1S5B-AZUL-S', 80, 'AZUL', 'S', '2026-03-24 23:41:44.724489+00', '2026-03-24 23:41:44.724489+00', NULL, 2.5, 0, 16, 40, 'b1000000-0000-0000-0000-000000000004'),
	('57ba6276-e1c9-4910-8eeb-06c98c3fc298', '653b0aa8-39e5-403e-b9b6-35eb5d9bfffe', 'VESO1HA-NEGRO-S', 250, 'NEGRO', 'S', '2026-03-24 23:41:44.756608+00', '2026-03-24 23:41:44.756608+00', NULL, 8.5, 0, 16, 136, 'b1000000-0000-0000-0000-000000000001'),
	('a0fa1635-c8fc-4713-a869-8502dbc041f9', 'd03a7956-3851-4a62-9b67-4f44acd1de73', 'VESS715-BEIGE-S', 200, 'BEIGE', 'S', '2026-03-25 01:26:24.211422+00', '2026-03-27 12:59:17.367203+00', NULL, 6.48, 0.30, 16, 108.48, 'b1000000-0000-0000-0000-000000000012'),
	('f8d25909-538b-4864-b67e-179016e38e08', 'd03a7956-3851-4a62-9b67-4f44acd1de73', 'VESS715-GUINDO-M', 200, 'GUINDO', 'M', '2026-03-25 01:26:24.211422+00', '2026-03-27 12:59:17.367203+00', NULL, 6.48, 0.30, 16, 108.48, 'b1000000-0000-0000-0000-000000000018'),
	('a30c26e5-23d3-479d-a63d-1b4e489cd262', '62937942-d07e-4c8a-a7e1-e652e01d1b11', 'VESCKGL-BEIGE-M', 250, 'BEIGE', 'M', '2026-03-25 01:26:24.224779+00', '2026-03-27 12:59:17.367203+00', NULL, 6.61, 0.30, 16, 110.56, 'b1000000-0000-0000-0000-000000000012'),
	('8e03135d-8327-447b-bc14-31718d1e9dfd', '63e82e52-0876-4563-8fb8-c7e2df612beb', 'VESNJAL-CREMA-M', 250, 'CREMA', 'M', '2026-03-25 01:26:24.237128+00', '2026-03-27 12:59:17.367203+00', NULL, 7.18, 0.30, 16, 119.68, 'b1000000-0000-0000-0000-000000000020'),
	('1ea728ab-f2a7-40ca-b50a-9daf8f4e702b', 'c50988f1-2208-4b0a-a132-bd8b5e070c9e', 'VESCXRD-BEIGE-S', 200, 'BEIGE', 'S', '2026-03-25 01:26:24.25276+00', '2026-03-27 12:59:17.367203+00', NULL, 6.36, 0.30, 16, 106.56, 'b1000000-0000-0000-0000-000000000012'),
	('9c2ef179-dbc3-469c-ad3e-975f9638c77a', '65923082-a84b-45a8-bd60-13c10e1b45d5', 'VESUE4I-BEIGE-S', 200, 'BEIGE', 'S', '2026-03-25 01:26:24.262044+00', '2026-03-27 12:59:17.367203+00', NULL, 8.93, 0.30, 16, 147.68, 'b1000000-0000-0000-0000-000000000012'),
	('0da344d6-fae0-41b2-a52d-1bda4e84ad98', 'a813b159-cb35-47fb-9607-9c246de0548d', 'VESLZTW-BEIGE-S', 200, 'BEIGE', 'S', '2026-03-25 01:26:24.279419+00', '2026-03-27 12:59:17.367203+00', NULL, 8.95, 0.30, 16, 148.00, 'b1000000-0000-0000-0000-000000000012'),
	('22f28e23-85fa-4a2f-9eb2-735e524ed7c8', 'f3a61c7a-f9c3-4b4c-bae4-0be16a6b4ee9', 'VESB67A-BEIGE-M', 250, 'BEIGE', 'M', '2026-03-25 01:26:24.2895+00', '2026-03-27 12:59:17.367203+00', NULL, 8.63, 0.30, 16, 142.88, 'b1000000-0000-0000-0000-000000000012'),
	('5a1e074c-52ce-419e-96db-b07d02cea9c1', '56116eff-754c-49a8-b1bd-a136889d495b', 'VESAMMK-ROSA-L', 150, 'ROSA', 'L', '2026-03-25 01:26:24.304432+00', '2026-03-27 12:59:17.367203+00', NULL, 5, 0.30, 16, 84.80, 'b1000000-0000-0000-0000-000000000007'),
	('950f4016-24a6-4ce5-8cd6-05cd946d2eea', '6a657c5c-2e27-4f51-a162-0474b56f1e65', 'VESP0RD-ROJO-S', 150, 'ROJO', 'S', '2026-03-25 01:26:24.315339+00', '2026-03-27 12:59:17.367203+00', NULL, 4.67, 0.30, 16, 79.52, 'b1000000-0000-0000-0000-000000000003'),
	('07946f62-db37-484f-868f-007169a808fa', '6a657c5c-2e27-4f51-a162-0474b56f1e65', 'VESP0RD-ROJO-L', 150, 'ROJO', 'L', '2026-03-25 01:26:24.315339+00', '2026-03-27 12:59:17.367203+00', NULL, 4.67, 0.30, 16, 79.52, 'b1000000-0000-0000-0000-000000000003'),
	('8cbee79d-4c5b-4056-b7e0-dc8939763d7e', 'e2fc25ad-0d8f-4ef4-956b-0fd96499a50f', 'VESYCKG-CELESTE-S', 220, 'CELESTE', 'S', '2026-03-25 01:26:24.327614+00', '2026-03-27 12:59:17.367203+00', NULL, 7.12, 0.30, 16, 118.72, 'b1000000-0000-0000-0000-000000000014'),
	('959be026-d010-4494-8fb7-bd0f03c1ef8d', '56835970-9c2d-4ff3-814e-255ae553b06a', 'VESLFMB-CAFE-M', 200, 'CAFE', 'M', '2026-03-25 01:26:24.392288+00', '2026-03-27 12:59:17.367203+00', NULL, 8.5, 0.30, 16, 140.80, 'b1000000-0000-0000-0000-000000000011'),
	('bea60aed-f1a7-45bf-bac8-e74e132231e2', '0c9eb240-908c-4dd0-bc81-4f07c19fe731', 'VESA5R3-NEGRO-S', 150, 'NEGRO', 'S', '2026-03-25 01:26:24.411877+00', '2026-03-27 12:59:17.367203+00', NULL, 4.75, 0.30, 16, 80.80, 'b1000000-0000-0000-0000-000000000001'),
	('c20e0f7e-4f84-49ed-a3d9-d8303f6204fa', '3f8603fb-973e-49b3-ab92-4b9cddea0557', 'VES9QCS-NARANJA-S', 150, 'NARANJA', 'S', '2026-03-25 01:26:24.433821+00', '2026-03-27 12:59:17.367203+00', NULL, 10.94, 0.30, 16, 179.84, 'b1000000-0000-0000-0000-000000000009'),
	('12c568bc-0b0b-4059-9516-fe7e55d0cedf', '8d811831-8143-424f-96ed-891f795b66fa', 'VES0BNK-CELESTE-M', 150, 'CELESTE', 'M', '2026-03-25 01:26:24.446482+00', '2026-03-27 12:59:17.367203+00', NULL, 9.89, 0.30, 16, 163.04, 'b1000000-0000-0000-0000-000000000014'),
	('9c4b16f5-4709-44a3-83b4-d57e44f53a2c', '0e4a1158-d9dc-46fa-91b9-d444ccf6bd2f', 'VESLLVX-BEIGE-S', 200, 'BEIGE', 'S', '2026-03-25 01:26:24.471001+00', '2026-03-27 12:59:17.367203+00', NULL, 8.5, 0.30, 16, 140.80, 'b1000000-0000-0000-0000-000000000012'),
	('68f2a6b1-d61f-4bbe-b5b0-9746458127f6', '87b2d5f0-c264-4224-97b8-8fbe760393b6', 'VES8RGC-FUCSIA-S', 220, 'FUCSIA', 'S', '2026-03-25 01:26:24.487028+00', '2026-03-27 12:59:17.367203+00', NULL, 10, 0.30, 16, 164.80, 'b1000000-0000-0000-0000-000000000015'),
	('1d62e8f8-7e5c-4d2a-a4c2-f15aa836c420', '4772a7ac-9a1b-4993-99b8-d887f0719d71', 'VES6G8I-BLANCO-S', 220, 'BLANCO', 'S', '2026-03-25 01:26:24.084554+00', '2026-03-27 12:59:17.367203+00', NULL, 4.11, 0.30, 16, 70.56, 'b1000000-0000-0000-0000-000000000002'),
	('71242d44-cbd3-4085-98a6-55a95bc07c6b', 'c801dcde-a6d5-4a9c-b639-6cf2bf85eb2e', 'VESO1XK-CELESTE-S', 250, 'CELESTE', 'S', '2026-03-25 01:26:24.201366+00', '2026-03-27 12:59:17.367203+00', NULL, 8.02, 0.30, 16, 133.12, 'b1000000-0000-0000-0000-000000000014'),
	('66cbab15-fcb9-4f02-ad25-524c5703b7a8', 'ac94efe8-bb57-439a-9a93-6b132ab3fdb6', 'BLUO5I9-AZUL-S', 150, 'AZUL', 'S', '2026-03-25 21:02:51.268062+00', '2026-03-29 21:02:42.399274+00', NULL, 3.62, 0.32, 16, 63.04, 'b1000000-0000-0000-0000-000000000004'),
	('e5ec318e-a4e8-4358-a8dc-0b3af09468c1', 'ac94efe8-bb57-439a-9a93-6b132ab3fdb6', 'BLUO5I9-AZUL-M', 150, 'AZUL', 'M', '2026-03-25 21:02:51.268062+00', '2026-03-29 21:02:42.399274+00', NULL, 3.62, 0.32, 16, 63.04, 'b1000000-0000-0000-0000-000000000004'),
	('81896dde-77ea-431a-a2a6-c69670165873', 'daf53e84-23df-4705-8016-6580c67c27fb', 'BLUXMBU-NEGRO-S', 180, 'NEGRO', 'S', '2026-03-25 21:02:51.474619+00', '2026-03-29 21:02:42.399274+00', NULL, 4.57, 0.32, 16, 78.24, 'b1000000-0000-0000-0000-000000000001'),
	('12f75a26-50bb-481e-a768-28b0f0cc8dff', 'daf53e84-23df-4705-8016-6580c67c27fb', 'BLUXMBU-NEGRO-M', 180, 'NEGRO', 'M', '2026-03-25 21:02:51.474619+00', '2026-03-29 21:02:42.399274+00', NULL, 4.57, 0.32, 16, 78.24, 'b1000000-0000-0000-0000-000000000001'),
	('e9f04402-ddee-4695-aec3-6c6dca2766ea', 'daf53e84-23df-4705-8016-6580c67c27fb', 'BLUXMBU-NEGRO-L', 180, 'NEGRO', 'L', '2026-03-25 21:02:51.474619+00', '2026-03-29 21:02:42.399274+00', NULL, 4.57, 0.32, 16, 78.24, 'b1000000-0000-0000-0000-000000000001'),
	('2d6ffd23-5866-431d-993e-f9165f780b71', '4b04b1df-6b1a-4c1d-983b-c2a75205c5f6', 'BLUY7UG-PLOMO-S', 180, 'PLOMO', 'S', '2026-03-25 21:02:51.698678+00', '2026-03-29 21:02:42.399274+00', NULL, 5.17, 0.32, 16, 87.84, '61bee13b-ed8c-44de-ba94-c07d9abead58'),
	('91b044e7-63e6-43b8-989a-f4064a69cf47', '4b04b1df-6b1a-4c1d-983b-c2a75205c5f6', 'BLUY7UG-PLOMO-M', 180, 'PLOMO', 'M', '2026-03-25 21:02:51.698678+00', '2026-03-29 21:02:42.399274+00', NULL, 5.17, 0.32, 16, 87.84, '61bee13b-ed8c-44de-ba94-c07d9abead58'),
	('407ebf95-ef6d-4932-8c95-1d926438c620', '4b04b1df-6b1a-4c1d-983b-c2a75205c5f6', 'BLUY7UG-VERDE-M', 180, 'VERDE', 'M', '2026-03-25 21:02:51.698678+00', '2026-03-29 21:02:42.399274+00', NULL, 6.76, 0.32, 16, 113.28, 'b1000000-0000-0000-0000-000000000005'),
	('1d5232d8-d75b-47e3-94b4-15bf00215375', '4b04b1df-6b1a-4c1d-983b-c2a75205c5f6', 'BLUY7UG-NEGRO-S', 180, 'NEGRO', 'S', '2026-03-25 21:02:51.698678+00', '2026-03-29 21:02:42.399274+00', NULL, 7.12, 0.32, 16, 119.04, 'b1000000-0000-0000-0000-000000000001'),
	('2566a6ca-1824-46da-9f60-d4a48a1c9d07', 'ae888eb2-e43f-44cd-b305-15f336a9749e', 'BLUMWNX-PLOMO-S', 180, 'PLOMO', 'S', '2026-03-25 21:02:51.772642+00', '2026-03-29 21:02:42.399274+00', NULL, 6.88, 0.32, 16, 115.20, '61bee13b-ed8c-44de-ba94-c07d9abead58'),
	('4f757aa1-7393-4845-81ea-a2a3885dd374', 'ae888eb2-e43f-44cd-b305-15f336a9749e', 'BLUMWNX-BLANCO-S', 180, 'BLANCO', 'S', '2026-03-25 21:02:51.772642+00', '2026-03-29 21:02:42.399274+00', NULL, 6.53, 0.32, 16, 109.60, 'b1000000-0000-0000-0000-000000000002'),
	('ecccf587-6c2e-4bfd-87c3-b1596ff3cbd1', 'ae888eb2-e43f-44cd-b305-15f336a9749e', 'BLUMWNX-BLANCO-M', 180, 'BLANCO', 'M', '2026-03-25 21:02:51.772642+00', '2026-03-29 21:02:42.399274+00', NULL, 6.53, 0.32, 16, 109.60, 'b1000000-0000-0000-0000-000000000002'),
	('a1d0adf5-029a-411e-beb0-b326415d3927', 'ae888eb2-e43f-44cd-b305-15f336a9749e', 'BLUMWNX-GUINDO-S', 180, 'GUINDO', 'S', '2026-03-25 21:02:51.772642+00', '2026-03-29 21:02:42.399274+00', NULL, 3.27, 0.32, 16, 57.44, 'b1000000-0000-0000-0000-000000000018'),
	('27571329-6307-46bf-b184-f967f8311547', '9132250f-d623-4362-bbfa-84c3b9c619a6', 'BLUA2RR-CAFE-S', 180, 'CAFE', 'S', '2026-03-25 21:02:51.87419+00', '2026-03-29 21:02:42.399274+00', NULL, 4.38, 0.32, 16, 75.20, 'b1000000-0000-0000-0000-000000000011'),
	('a5d40599-65f2-4b2d-9cb1-f14be89e6848', '9132250f-d623-4362-bbfa-84c3b9c619a6', 'BLUA2RR-CAFE-M', 180, 'CAFE', 'M', '2026-03-25 21:02:51.87419+00', '2026-03-29 21:02:42.399274+00', NULL, 4.38, 0.32, 16, 75.20, 'b1000000-0000-0000-0000-000000000011'),
	('a5ee6eeb-ef5f-44d9-a885-5769041a5cab', '9132250f-d623-4362-bbfa-84c3b9c619a6', 'BLUA2RR-CAFE-L', 180, 'CAFE', 'L', '2026-03-25 21:02:51.87419+00', '2026-03-29 21:02:42.399274+00', NULL, 4.38, 0.32, 16, 75.20, 'b1000000-0000-0000-0000-000000000011'),
	('ea8ea87d-4720-4a4d-ae4d-aec8e3baf267', '9132250f-d623-4362-bbfa-84c3b9c619a6', 'BLUA2RR-BEIGE-M', 180, 'BEIGE', 'M', '2026-03-25 21:02:51.87419+00', '2026-03-29 21:02:42.399274+00', NULL, 4.9, 0.32, 16, 83.52, 'b1000000-0000-0000-0000-000000000012'),
	('d8d49d0f-1f54-4b48-9199-b4f5d4931025', '9132250f-d623-4362-bbfa-84c3b9c619a6', 'BLUA2RR-BEIGE-L', 180, 'BEIGE', 'L', '2026-03-25 21:02:51.87419+00', '2026-03-29 21:02:42.399274+00', NULL, 4.9, 0.32, 16, 83.52, 'b1000000-0000-0000-0000-000000000012'),
	('e7aa2e4d-9719-4591-9706-8fc9c8332a99', '9132250f-d623-4362-bbfa-84c3b9c619a6', 'BLUA2RR-AZUL-S', 180, 'AZUL', 'S', '2026-03-25 21:02:51.87419+00', '2026-03-29 21:02:42.399274+00', NULL, 5.18, 0.32, 16, 88.00, 'b1000000-0000-0000-0000-000000000004'),
	('6a129013-db86-477f-b0d2-efe6b60bcfe8', '9132250f-d623-4362-bbfa-84c3b9c619a6', 'BLUA2RR-VERDE-M', 180, 'VERDE', 'M', '2026-03-25 21:02:51.87419+00', '2026-03-29 21:02:42.399274+00', NULL, 7.97, 0.32, 16, 132.64, 'b1000000-0000-0000-0000-000000000005'),
	('47bbf68f-17da-4d5b-8beb-74a3810e9d4d', '0e30d178-572b-49f2-a41b-5fc18bf2d69b', 'BLU3GGQ-PLOMO-S', 180, 'PLOMO', 'S', '2026-03-25 21:02:51.92475+00', '2026-03-29 21:02:42.399274+00', NULL, 4.1, 0.32, 16, 70.72, '61bee13b-ed8c-44de-ba94-c07d9abead58'),
	('7b7aee38-988e-46f0-b2b9-fda5e0b517b0', '0e30d178-572b-49f2-a41b-5fc18bf2d69b', 'BLU3GGQ-BEIGE-S', 180, 'BEIGE', 'S', '2026-03-25 21:02:51.92475+00', '2026-03-29 21:02:42.399274+00', NULL, 4.38, 0.32, 16, 75.20, 'b1000000-0000-0000-0000-000000000012'),
	('ff22c827-0162-4b68-b43d-1c1a93f00630', 'af6749bd-254d-48e0-82cd-46827201b63f', 'BLU649V-NEGRO-S', 180, 'NEGRO', 'S', '2026-03-25 21:02:52.047376+00', '2026-03-29 21:02:42.399274+00', NULL, 6.28, 0.32, 16, 105.60, 'b1000000-0000-0000-0000-000000000001'),
	('b57c61ab-11fd-44b4-859d-97c4c325c389', 'af6749bd-254d-48e0-82cd-46827201b63f', 'BLU649V-NEGRO-M', 180, 'NEGRO', 'M', '2026-03-25 21:02:52.047376+00', '2026-03-30 13:48:33.714342+00', NULL, 6, 40.00, 10.5, 483.00, 'b1000000-0000-0000-0000-000000000001'),
	('4998b6c8-b698-4323-8972-3db12cef4510', '6f21366f-e84c-4200-9a74-b5dafc4faddf', 'LEN0VMS-NEGRO-S', 200, 'NEGRO', 'S', '2026-04-01 02:18:52.517548+00', '2026-04-01 02:18:52.517548+00', NULL, 4.27, 0, 16, 68.32, 'b1000000-0000-0000-0000-000000000001'),
	('81587715-2409-45cb-a0e8-12ee7e9acb02', '6f21366f-e84c-4200-9a74-b5dafc4faddf', 'LEN0VMS-GUINDO-S', 200, 'GUINDO', 'S', '2026-04-01 02:18:52.517548+00', '2026-04-01 02:18:52.517548+00', NULL, 4.27, 0, 16, 68.32, 'b1000000-0000-0000-0000-000000000018'),
	('d1f2cc74-02df-4d24-9509-9fde52221dc9', '6f21366f-e84c-4200-9a74-b5dafc4faddf', 'LEN0VMS-FUCSIA-S', 200, 'FUCSIA', 'S', '2026-04-01 02:18:52.517548+00', '2026-04-01 02:18:52.517548+00', NULL, 3.75, 0, 16, 60, 'b1000000-0000-0000-0000-000000000015'),
	('01b25435-3129-40f9-8599-fefa7234ce77', '1ed70edc-5f04-40de-a111-2ea44cda77eb', 'LENKA38-NEGRO-S', 200, 'NEGRO', 'S', '2026-04-01 02:18:52.573899+00', '2026-04-01 02:18:52.573899+00', NULL, 3.94, 0, 16, 63.04, 'b1000000-0000-0000-0000-000000000001'),
	('a367206a-297e-4420-8098-1fc698fcd072', '1ed70edc-5f04-40de-a111-2ea44cda77eb', 'LENKA38-GUINDO-S', 200, 'GUINDO', 'S', '2026-04-01 02:18:52.573899+00', '2026-04-01 02:18:52.573899+00', NULL, 3.94, 0, 16, 63.04, 'b1000000-0000-0000-0000-000000000018'),
	('4feccfe9-14a4-46c7-bc53-420dddf0dda2', '1ed70edc-5f04-40de-a111-2ea44cda77eb', 'LENKA38-ROSA-S', 200, 'ROSA', 'S', '2026-04-01 02:18:52.573899+00', '2026-04-01 02:18:52.573899+00', NULL, 3.96, 0, 16, 63.36, 'b1000000-0000-0000-0000-000000000007'),
	('d754f32b-d350-471d-bcd3-19e4e44df258', 'c8745579-2a0c-437f-9dd1-5f4a75962c51', 'LEN6P0H-LILA-S', 200, 'LILA', 'S', '2026-04-01 02:18:52.611559+00', '2026-04-01 02:18:52.611559+00', NULL, 4.32, 0, 16, 69.12, 'b1000000-0000-0000-0000-000000000016'),
	('f9105962-eef2-459a-9725-cb2aec4e1c93', 'c8745579-2a0c-437f-9dd1-5f4a75962c51', 'LEN6P0H-CELESTE-S', 200, 'CELESTE', 'S', '2026-04-01 02:18:52.611559+00', '2026-04-01 02:18:52.611559+00', NULL, 4.32, 0, 16, 69.12, 'b1000000-0000-0000-0000-000000000014'),
	('0d26d7ba-8ad7-4da6-891f-fc234846fb41', 'c8745579-2a0c-437f-9dd1-5f4a75962c51', 'LEN6P0H-NEGRO-S', 200, 'NEGRO', 'S', '2026-04-01 02:18:52.611559+00', '2026-04-01 02:18:52.611559+00', NULL, 4.06, 0, 16, 64.96, 'b1000000-0000-0000-0000-000000000001'),
	('49d4a455-a1f5-42df-8140-25af0ffc5aba', '7d11a5d9-7fd9-492c-bed2-f9d626fe2b4c', 'LENCF3Y-ROSA-S', 200, 'ROSA', 'S', '2026-04-01 02:18:52.631288+00', '2026-04-01 02:18:52.631288+00', NULL, 4.06, 0, 16, 64.96, 'b1000000-0000-0000-0000-000000000007'),
	('f497fad2-49be-4448-9ca0-cf5cf546fdca', '7d11a5d9-7fd9-492c-bed2-f9d626fe2b4c', 'LENCF3Y-GUINDO-S', 200, 'GUINDO', 'S', '2026-04-01 02:18:52.631288+00', '2026-04-01 02:18:52.631288+00', NULL, 4.5, 0, 16, 72, 'b1000000-0000-0000-0000-000000000018'),
	('afeefdb2-d5a9-4c44-8ee4-282da6c29a14', '7d11a5d9-7fd9-492c-bed2-f9d626fe2b4c', 'LENCF3Y-ROSA-M', 200, 'ROSA', 'M', '2026-04-01 02:18:52.631288+00', '2026-04-01 02:18:52.631288+00', NULL, 4.06, 0, 16, 64.96, 'b1000000-0000-0000-0000-000000000007'),
	('4e161add-aef6-49bc-9848-ef55e67b3477', '7d11a5d9-7fd9-492c-bed2-f9d626fe2b4c', 'LENCF3Y-GUINDO-L', 200, 'GUINDO', 'L', '2026-04-01 02:18:52.631288+00', '2026-04-01 02:18:52.631288+00', NULL, 4.5, 0, 16, 72, 'b1000000-0000-0000-0000-000000000018'),
	('de3d262b-57b0-43c5-8a30-93dfd1c2cd74', '547ee04d-4aaf-4620-b5d7-43802d6f0d36', 'LENE8FQ-NEGRO-L', 200, 'NEGRO', 'L', '2026-04-01 02:18:52.646423+00', '2026-04-01 02:18:52.646423+00', NULL, 2.05, 0, 16, 32.8, 'b1000000-0000-0000-0000-000000000001'),
	('09739dca-dcaa-4684-80c0-3d85ac852830', '547ee04d-4aaf-4620-b5d7-43802d6f0d36', 'LENE8FQ-ROSA-L', 200, 'ROSA', 'L', '2026-04-01 02:18:52.646423+00', '2026-04-01 02:18:52.646423+00', NULL, 2.82, 0, 16, 45.12, 'b1000000-0000-0000-0000-000000000007'),
	('a9f43914-f318-4a32-8c1e-c9042155e209', 'b9bb3bc9-3b1a-454d-8dca-9419de7a5a6e', 'LENWK5P-CELESTE-S', 200, 'CELESTE', 'S', '2026-04-01 02:18:52.657316+00', '2026-04-01 02:18:52.657316+00', NULL, 3.36, 0, 16, 53.76, 'b1000000-0000-0000-0000-000000000014'),
	('1d397f6d-f117-4bf4-9016-4d656c6d71cf', 'b9bb3bc9-3b1a-454d-8dca-9419de7a5a6e', 'LENWK5P-CELESTE-M', 200, 'CELESTE', 'M', '2026-04-01 02:18:52.657316+00', '2026-04-01 02:18:52.657316+00', NULL, 3.36, 0, 16, 53.76, 'b1000000-0000-0000-0000-000000000014'),
	('3ae5f3f4-6963-4351-af21-6e3140bddca1', 'b9bb3bc9-3b1a-454d-8dca-9419de7a5a6e', 'LENWK5P-LILA-S', 200, 'LILA', 'S', '2026-04-01 02:18:52.657316+00', '2026-04-01 02:18:52.657316+00', NULL, 3.36, 0, 16, 53.76, 'b1000000-0000-0000-0000-000000000016'),
	('16b5cab5-9400-4bc8-a7d7-bc761df4b115', 'b9bb3bc9-3b1a-454d-8dca-9419de7a5a6e', 'LENWK5P-NEGRO-S', 200, 'NEGRO', 'S', '2026-04-01 02:18:52.657316+00', '2026-04-01 02:18:52.657316+00', NULL, 3.54, 0, 16, 56.64, 'b1000000-0000-0000-0000-000000000001'),
	('0ba426ea-589c-4d3a-a3f3-1b94815b8e8a', 'fe893beb-942d-405d-ba80-d58ab20850c8', 'LENYSR6-CELESTE-S', 200, 'CELESTE', 'S', '2026-04-01 02:18:52.670986+00', '2026-04-01 02:18:52.670986+00', NULL, 3.05, 0, 16, 48.8, 'b1000000-0000-0000-0000-000000000014'),
	('7559a786-5582-43a2-87ea-ff57e082f637', 'fe893beb-942d-405d-ba80-d58ab20850c8', 'LENYSR6-ROSA-S', 200, 'ROSA', 'S', '2026-04-01 02:18:52.670986+00', '2026-04-01 02:18:52.670986+00', NULL, 3.26, 0, 16, 52.16, 'b1000000-0000-0000-0000-000000000007'),
	('a975e4ba-5de6-43f5-be65-3332e373372c', '8943c24c-e1f0-4237-a224-390b71b58e57', 'LENE1MZ-ROJO-S', 200, 'ROJO', 'S', '2026-04-01 02:18:52.68167+00', '2026-04-01 02:18:52.68167+00', NULL, 6.1, 0, 16, 97.6, 'b1000000-0000-0000-0000-000000000003'),
	('427da570-3693-426c-99db-856c54f4037f', '8943c24c-e1f0-4237-a224-390b71b58e57', 'LENE1MZ-BLANCO-S', 200, 'BLANCO', 'S', '2026-04-01 02:18:52.68167+00', '2026-04-01 02:18:52.68167+00', NULL, 6.09, 0, 16, 97.44, 'b1000000-0000-0000-0000-000000000002'),
	('25189c6d-d3b3-49f0-9e39-dc944528eaf7', '7bf7bb44-2f87-4a83-a3cf-5aab014e10de', 'LEN5GPV-NEGRO-S', 200, 'NEGRO', 'S', '2026-04-01 02:18:52.696717+00', '2026-04-01 02:18:52.696717+00', NULL, 3.72, 0, 16, 59.52, 'b1000000-0000-0000-0000-000000000001'),
	('c1bc9f28-fc58-4514-a22a-8ab6cbbfa134', '8f431531-6038-45b0-9265-d907d8b32e92', 'LENJI6J-CORAL-S', 200, 'CORAL', 'S', '2026-04-01 02:18:52.717117+00', '2026-04-01 02:18:52.717117+00', NULL, 3.06, 0, 16, 48.96, 'b1000000-0000-0000-0000-000000000023'),
	('7e6ef019-f75b-4e1f-a837-d8eec35d21ee', '8f431531-6038-45b0-9265-d907d8b32e92', 'LENJI6J-CORAL-M', 200, 'CORAL', 'M', '2026-04-01 02:18:52.717117+00', '2026-04-01 02:18:52.717117+00', NULL, 3.06, 0, 16, 48.96, 'b1000000-0000-0000-0000-000000000023'),
	('7b8fba33-0abd-46f9-bb64-725041524ae3', '8f431531-6038-45b0-9265-d907d8b32e92', 'LENJI6J-CORAL-L', 200, 'CORAL', 'L', '2026-04-01 02:18:52.717117+00', '2026-04-01 02:18:52.717117+00', NULL, 3.06, 0, 16, 48.96, 'b1000000-0000-0000-0000-000000000023'),
	('8753549d-d271-4fa0-b51a-c4962b354a2d', '8f431531-6038-45b0-9265-d907d8b32e92', 'LENJI6J-LILA-L', 200, 'LILA', 'L', '2026-04-01 02:18:52.717117+00', '2026-04-01 02:18:52.717117+00', NULL, 3.06, 0, 16, 48.96, 'b1000000-0000-0000-0000-000000000016'),
	('bfefbdad-96ba-4991-aa2a-f1005e7cbf19', '2a5b7e2d-eb87-4260-b1fa-f045e19f88ee', 'LEN8ODG-BLANCO-L', 180, 'BLANCO', 'L', '2026-04-01 02:18:52.794292+00', '2026-04-01 02:18:52.794292+00', NULL, 3.5, 0, 16, 56, 'b1000000-0000-0000-0000-000000000002'),
	('4bc17ac5-5093-4aac-bd42-810c516124b6', '6dda877b-d2ae-4492-ba0d-c61de1f3f902', 'LENRW40-ROSA-S', 200, 'ROSA', 'S', '2026-04-01 02:18:52.849164+00', '2026-04-01 02:18:52.849164+00', NULL, 3.26, 0, 16, 52.16, 'b1000000-0000-0000-0000-000000000007'),
	('19083454-080b-4c99-90b5-04829f0bd237', '6dda877b-d2ae-4492-ba0d-c61de1f3f902', 'LENRW40-ROSA-L', 200, 'ROSA', 'L', '2026-04-01 02:18:52.849164+00', '2026-04-01 02:18:52.849164+00', NULL, 3.26, 0, 16, 52.16, 'b1000000-0000-0000-0000-000000000007'),
	('451a4627-4f81-4255-81ec-60f403ff03b8', '297d4aa8-3435-4625-979f-45f6a95a2246', 'LEN5L3M-ROJO-S', 200, 'ROJO', 'S', '2026-04-01 02:18:52.893533+00', '2026-04-01 02:18:52.893533+00', NULL, 3.97, 0, 16, 63.52, 'b1000000-0000-0000-0000-000000000003'),
	('55698e32-29d2-4702-921e-027dbafdc153', '1a93a397-2296-4042-9e5c-1d73eac502df', 'LEN8U2Q-ROJO-S', 180, 'ROJO', 'S', '2026-04-01 02:18:52.928129+00', '2026-04-01 02:18:52.928129+00', NULL, 2.16, 0, 16, 34.56, 'b1000000-0000-0000-0000-000000000003'),
	('38f3dc4e-bd83-4599-b881-af323b4a5f50', 'c5e9dadb-46d0-48fe-a802-386f8f8e469f', 'LEN2BPV-CELESTE-S', 200, 'CELESTE', 'S', '2026-04-01 02:18:52.959477+00', '2026-04-01 02:18:52.959477+00', NULL, 3.46, 0, 16, 55.36, 'b1000000-0000-0000-0000-000000000014'),
	('00ad0b26-99a2-42c3-9ced-6015b6b63269', '5189056d-47a1-48ae-9e3b-dcfcf7fc8cfe', 'LENSWER-BLANCO-S', 200, 'BLANCO', 'S', '2026-04-01 02:18:52.985914+00', '2026-04-01 02:18:52.985914+00', NULL, 5.16, 0, 16, 82.56, 'b1000000-0000-0000-0000-000000000002'),
	('67407a0b-8f32-437c-aa9d-9da5d41b739c', 'a2c44817-81cd-437b-a07a-9d76043e18e5', 'LEN3EQ6-VERDE-S', 150, 'VERDE', 'S', '2026-04-01 02:18:53.010422+00', '2026-04-01 02:18:53.010422+00', NULL, 3.03, 0, 16, 48.48, 'b1000000-0000-0000-0000-000000000005'),
	('36ef3d5e-7217-4f10-9c5a-652834d5657a', 'd9b071a2-3951-4f34-8c95-cebad1569ec9', 'LEN7AQL-NEGRO-S', 180, 'NEGRO', 'S', '2026-04-01 02:18:53.040926+00', '2026-04-01 02:18:53.040926+00', NULL, 5.05, 0, 16, 80.8, 'b1000000-0000-0000-0000-000000000001'),
	('c69e1b68-5101-4a39-8633-8b16ef701dbb', '273ace22-8822-4721-bccd-b823a5814692', 'LENZ922-NEGRO-S', 250, 'NEGRO', 'S', '2026-04-01 02:18:53.08473+00', '2026-04-01 02:18:53.08473+00', NULL, 6.98, 0, 16, 111.68, 'b1000000-0000-0000-0000-000000000001'),
	('b4504c64-b51f-45a7-98e8-c69f7232c51a', '952ffdf3-1413-42e8-9c44-b789e0706fe1', 'LENPMMU-FUCSIA-S', 220, 'FUCSIA', 'S', '2026-04-01 02:18:53.140812+00', '2026-04-01 02:18:53.140812+00', NULL, 4.91, 0, 16, 78.56, 'b1000000-0000-0000-0000-000000000015'),
	('6dc723a0-8b3c-4570-a5be-b8a42b0997e0', '088509f7-7c3e-4c5d-aa2f-0b42ff63f64b', 'LEN2NAA-LILA-S', 200, 'LILA', 'S', '2026-04-01 02:18:52.735808+00', '2026-04-01 02:18:52.735808+00', NULL, 4.47, 0, 16, 71.52, 'b1000000-0000-0000-0000-000000000016'),
	('b73442ef-bbd0-4f28-b4d2-5a843c9b248a', '088509f7-7c3e-4c5d-aa2f-0b42ff63f64b', 'LEN2NAA-LILA-M', 200, 'LILA', 'M', '2026-04-01 02:18:52.735808+00', '2026-04-01 02:18:52.735808+00', NULL, 4.47, 0, 16, 71.52, 'b1000000-0000-0000-0000-000000000016'),
	('b2f2cd9d-08a4-49de-9544-0f640a1f27ec', '49e8273a-9671-4e99-8ca1-5ddae4f79e68', 'LENWX7E-GUINDO-S', 200, 'GUINDO', 'S', '2026-04-01 02:18:52.809907+00', '2026-04-01 02:18:52.809907+00', NULL, 3.14, 0, 16, 50.24, 'b1000000-0000-0000-0000-000000000018'),
	('77ce2f11-e9ba-496a-b11f-65947ef33ba3', '49e8273a-9671-4e99-8ca1-5ddae4f79e68', 'LENWX7E-BLANCO-S', 200, 'BLANCO', 'S', '2026-04-01 02:18:52.809907+00', '2026-04-01 02:18:52.809907+00', NULL, 3.36, 0, 16, 53.76, 'b1000000-0000-0000-0000-000000000002'),
	('8aa46d67-9f08-4c11-b8ea-1c1a955bd06b', '49e8273a-9671-4e99-8ca1-5ddae4f79e68', 'LENWX7E-NEGRO-S', 200, 'NEGRO', 'S', '2026-04-01 02:18:52.809907+00', '2026-04-01 02:18:52.809907+00', NULL, 3.14, 0, 16, 50.24, 'b1000000-0000-0000-0000-000000000001'),
	('cad87ea8-8f21-437e-ae90-f409ec61645e', '49e8273a-9671-4e99-8ca1-5ddae4f79e68', 'LENWX7E-ROJO-S', 200, 'ROJO', 'S', '2026-04-01 02:18:52.809907+00', '2026-04-01 02:18:52.809907+00', NULL, 3.3, 0, 16, 52.8, 'b1000000-0000-0000-0000-000000000003'),
	('ab7f7c6f-3197-45be-9e92-721657e72b2e', '49e8273a-9671-4e99-8ca1-5ddae4f79e68', 'LENWX7E-FUCSIA-M', 200, 'FUCSIA', 'M', '2026-04-01 02:18:52.809907+00', '2026-04-01 02:18:52.809907+00', NULL, 3.03, 0, 16, 48.48, 'b1000000-0000-0000-0000-000000000015'),
	('ae6b0da4-eeef-4900-b8c9-d75c022f30e8', '2b27361c-9c9a-42d1-b9bf-9909f967ba93', 'LENTNW8-BLANCO-S', 150, 'BLANCO', 'S', '2026-04-01 02:18:52.860741+00', '2026-04-01 02:18:52.860741+00', NULL, 6.17, 0, 16, 98.72, 'b1000000-0000-0000-0000-000000000002'),
	('62906e12-b4c0-4e66-b6eb-2f3a739a98de', '2b27361c-9c9a-42d1-b9bf-9909f967ba93', 'LENTNW8-BLANCO-M', 150, 'BLANCO', 'M', '2026-04-01 02:18:52.860741+00', '2026-04-01 02:18:52.860741+00', NULL, 6.17, 0, 16, 98.72, 'b1000000-0000-0000-0000-000000000002'),
	('b474d23f-11e6-43a3-9248-db649be0c391', 'c9efe204-9057-4abf-a1d7-226811ea3af2', 'LENBGTU-ROJO-S', 200, 'ROJO', 'S', '2026-04-01 02:18:52.905265+00', '2026-04-01 02:18:52.905265+00', NULL, 3.5, 0, 16, 56, 'b1000000-0000-0000-0000-000000000003'),
	('d6093c02-c396-4466-bf82-f4e518fc0105', '002219f2-6a21-42c1-8773-acb924767e3d', 'LENJOZ1-ROSA-S', 200, 'ROSA', 'S', '2026-04-01 02:18:52.936655+00', '2026-04-01 02:18:52.936655+00', NULL, 5.16, 0, 16, 82.56, 'b1000000-0000-0000-0000-000000000007'),
	('7a766398-213e-433c-8ab6-57287d7d9045', 'bf3f9d18-f460-4144-acdd-608afbad4853', 'LENNAYW-NEGRO-S', 150, 'NEGRO', 'S', '2026-04-01 02:18:52.966289+00', '2026-04-01 02:18:52.966289+00', NULL, 4.46, 0, 16, 71.36, 'b1000000-0000-0000-0000-000000000001'),
	('db79abc7-20f7-480c-ad95-bc265e597e63', '50a1a95c-1559-441c-9640-4bad0c25d283', 'LEN3PIP-NEGRO-S', 200, 'NEGRO', 'S', '2026-04-01 02:18:52.99133+00', '2026-04-01 02:18:52.99133+00', NULL, 3.69, 0, 16, 59.04, 'b1000000-0000-0000-0000-000000000001'),
	('7636e065-e66b-48f9-a4d2-299dbff6abc6', '07c083c5-ec12-4248-892c-a525adb54106', 'LENMNN4-GUINDO-M', 200, 'GUINDO', 'M', '2026-04-01 02:18:53.016883+00', '2026-04-01 02:18:53.016883+00', NULL, 3.96, 0, 16, 63.36, 'b1000000-0000-0000-0000-000000000018'),
	('af7382ad-ad03-4f7e-8279-32d39561a892', '8a624baa-d8e8-42ce-82b6-7bd24f802d31', 'LEN93WE-NEGRO-S', 180, 'NEGRO', 'S', '2026-04-01 02:18:53.050517+00', '2026-04-01 02:18:53.050517+00', NULL, 3.94, 0, 16, 63.04, 'b1000000-0000-0000-0000-000000000001'),
	('84d15f3d-3073-47a7-abae-83f8a07b6fb1', '7fbf3d3d-f0d4-410e-ab08-b53dd8fc8c7d', 'LEN51ZF-ROJO-S', 220, 'ROJO', 'S', '2026-04-01 02:18:53.098245+00', '2026-04-01 02:18:53.098245+00', NULL, 3.59, 0, 16, 57.44, 'b1000000-0000-0000-0000-000000000003'),
	('7777f2e7-3269-4311-b2ff-72236b23c08f', '7fbf3d3d-f0d4-410e-ab08-b53dd8fc8c7d', 'LEN51ZF-ROSA-M', 220, 'ROSA', 'M', '2026-04-01 02:18:53.098245+00', '2026-04-01 02:18:53.098245+00', NULL, 3.81, 0, 16, 60.96, 'b1000000-0000-0000-0000-000000000007'),
	('89e485ce-9820-436f-acf7-1ae58f8f095f', 'ea0ace9f-1059-4315-be8c-43db6dbee164', 'LENQJ0A-BLANCO-S', 200, 'BLANCO', 'S', '2026-04-01 02:18:52.756774+00', '2026-04-01 02:18:52.756774+00', NULL, 3.64, 0, 16, 58.24, 'b1000000-0000-0000-0000-000000000002'),
	('aa305b13-7727-4419-ac8b-7330d5b1a2ba', 'ea0ace9f-1059-4315-be8c-43db6dbee164', 'LENQJ0A-BLANCO-L', 200, 'BLANCO', 'L', '2026-04-01 02:18:52.756774+00', '2026-04-01 02:18:52.756774+00', NULL, 3.64, 0, 16, 58.24, 'b1000000-0000-0000-0000-000000000002'),
	('ba88b620-5888-4bd7-83f1-d4835af7afdb', 'e9eea41a-ebe6-49a7-b96f-28c00329043b', 'LENIW95-NEGRO-S', 200, 'NEGRO', 'S', '2026-04-01 02:18:52.819644+00', '2026-04-01 02:18:52.819644+00', NULL, 3.29, 0, 16, 52.64, 'b1000000-0000-0000-0000-000000000001'),
	('595c2f56-edd5-41d6-b8c9-c29ba179a86f', 'e9eea41a-ebe6-49a7-b96f-28c00329043b', 'LENIW95-NEGRO-L', 200, 'NEGRO', 'L', '2026-04-01 02:18:52.819644+00', '2026-04-01 02:18:52.819644+00', NULL, 3.29, 0, 16, 52.64, 'b1000000-0000-0000-0000-000000000001'),
	('01bd6c92-84dc-4d19-8ec7-d48347c9be42', '57daee6d-ed26-4ff1-9392-57db33f3476e', 'LEN6RB4-PRINT-S', 200, 'PRINT', 'S', '2026-04-01 02:18:52.872081+00', '2026-04-01 02:18:52.872081+00', NULL, 2.47, 0, 16, 39.52, 'b1000000-0000-0000-0000-000000000026'),
	('98a8272e-caaf-48b7-aa87-9570bee828ae', '57daee6d-ed26-4ff1-9392-57db33f3476e', 'LEN6RB4-PRINT-M', 200, 'PRINT', 'M', '2026-04-01 02:18:52.872081+00', '2026-04-01 02:18:52.872081+00', NULL, 2.47, 0, 16, 39.52, 'b1000000-0000-0000-0000-000000000026'),
	('0eb4ca45-be6a-41ab-84ae-06896cb6be85', '40d45caf-20ff-4f39-8078-4dbe9cb8e1d1', 'LENEWJV-ROSA-S', 200, 'ROSA', 'S', '2026-04-01 02:18:52.914342+00', '2026-04-01 02:18:52.914342+00', NULL, 5.57, 0, 16, 89.12, 'b1000000-0000-0000-0000-000000000007'),
	('75d37046-5005-4143-b330-6e84b611c02e', '40d45caf-20ff-4f39-8078-4dbe9cb8e1d1', 'LENEWJV-NEGRO-S', 200, 'NEGRO', 'S', '2026-04-01 02:18:52.914342+00', '2026-04-01 02:18:52.914342+00', NULL, 5.57, 0, 16, 89.12, 'b1000000-0000-0000-0000-000000000001'),
	('b95166a4-e4a4-45ff-9384-02b7bf009f93', '25148367-5f3e-4d63-84a7-6bfbf86f288b', 'LENDJP9-ROSA-S', 200, 'ROSA', 'S', '2026-04-01 02:18:52.944519+00', '2026-04-01 02:18:52.944519+00', NULL, 5.03, 0, 16, 80.48, 'b1000000-0000-0000-0000-000000000007'),
	('15233468-ca0a-4ad5-ad7c-eb94b01b9962', 'a1c39bdc-116d-4628-9cfd-7dbb94ef30c1', 'LEN4QNC-BLANCO-S', 200, 'BLANCO', 'S', '2026-04-01 02:18:52.972546+00', '2026-04-01 02:18:52.972546+00', NULL, 2.81, 0, 16, 44.96, 'b1000000-0000-0000-0000-000000000002'),
	('55230c4f-a2fc-4b50-82f8-abf62172faf7', 'a1152387-a8ff-47aa-8368-e59f5f67e37d', 'LENXRTO-PRINT-S', 150, 'PRINT', 'S', '2026-04-01 02:18:52.997616+00', '2026-04-01 02:18:52.997616+00', NULL, 3.71, 0, 16, 59.36, 'b1000000-0000-0000-0000-000000000026'),
	('40bdd9ad-b9be-4cd6-aeec-b9b65d4d637b', 'f99d4ea1-a0c5-43fe-88ff-e0e42508417f', 'LENHJMM-BLANCO-M', 200, 'BLANCO', 'M', '2026-04-01 02:18:53.022802+00', '2026-04-01 02:18:53.022802+00', NULL, 2.19, 0, 16, 35.04, 'b1000000-0000-0000-0000-000000000002'),
	('5eaee234-4083-4dee-b066-abc95949218d', 'f5d872e0-f041-46a7-9ea1-e2a6fbc3ad89', 'LENDZHQ-PRINT-S', 180, 'PRINT', 'S', '2026-04-01 02:18:53.062029+00', '2026-04-01 02:18:53.062029+00', NULL, 2.65, 0, 16, 42.4, 'b1000000-0000-0000-0000-000000000026'),
	('2190d2a4-d6f1-4d61-99bb-cec63a7371ec', '077552f3-80f5-4f4b-b2c3-af4c49176f80', 'LEN66SH-ROJO-S', 230, 'ROJO', 'S', '2026-04-01 02:18:53.11132+00', '2026-04-01 02:18:53.11132+00', NULL, 5.05, 0, 16, 80.8, 'b1000000-0000-0000-0000-000000000003'),
	('66589f96-e3b4-46a3-ac01-c8d2a813331f', '077552f3-80f5-4f4b-b2c3-af4c49176f80', 'LEN66SH-ROJO-L', 230, 'ROJO', 'L', '2026-04-01 02:18:53.11132+00', '2026-04-01 02:18:53.11132+00', NULL, 5.05, 0, 16, 80.8, 'b1000000-0000-0000-0000-000000000003'),
	('4344ce1e-2ff1-4b64-846c-a2a6a38185ed', '077552f3-80f5-4f4b-b2c3-af4c49176f80', 'LEN66SH-ROSA-L', 230, 'ROSA', 'L', '2026-04-01 02:18:53.11132+00', '2026-04-01 02:18:53.11132+00', NULL, 4.83, 0, 16, 77.28, 'b1000000-0000-0000-0000-000000000007'),
	('f7cf1f7e-b9be-4b5f-b747-969818c34bab', '077552f3-80f5-4f4b-b2c3-af4c49176f80', 'LEN66SH-BLANCO-L', 230, 'BLANCO', 'L', '2026-04-01 02:18:53.11132+00', '2026-04-01 02:18:53.11132+00', NULL, 5.08, 0, 16, 81.28, 'b1000000-0000-0000-0000-000000000002'),
	('ed717245-502b-435d-8305-a41f54a8043d', 'd20ddbad-ac84-42e0-9300-e69aff68ffe9', 'LENCBNQ-ROJO-S', 180, 'ROJO', 'S', '2026-04-01 02:18:52.769435+00', '2026-04-01 02:18:52.769435+00', NULL, 2.38, 0, 16, 38.08, 'b1000000-0000-0000-0000-000000000003'),
	('41ab6f27-9520-466b-978f-37a145f6f068', '3b764ed3-37ce-4458-87db-6aa22b96a3a1', 'LENRJP9-NEGRO-S', 200, 'NEGRO', 'S', '2026-04-01 02:18:52.833586+00', '2026-04-01 02:18:52.833586+00', NULL, 3.94, 0, 16, 63.04, 'b1000000-0000-0000-0000-000000000001'),
	('d106f349-76e6-47da-bb3d-5a74cb378053', '3b764ed3-37ce-4458-87db-6aa22b96a3a1', 'LENRJP9-NEGRO-M', 200, 'NEGRO', 'M', '2026-04-01 02:18:52.833586+00', '2026-04-01 02:18:52.833586+00', NULL, 3.94, 0, 16, 63.04, 'b1000000-0000-0000-0000-000000000001'),
	('067e56b6-19d7-481a-a326-ae2b5ac41e37', '3b764ed3-37ce-4458-87db-6aa22b96a3a1', 'LENRJP9-NEGRO-L', 200, 'NEGRO', 'L', '2026-04-01 02:18:52.833586+00', '2026-04-01 02:18:52.833586+00', NULL, 3.94, 0, 16, 63.04, 'b1000000-0000-0000-0000-000000000001'),
	('a2845854-e2b7-4c45-90ac-0fc17c1cd71f', '8cdc6394-8986-41ed-8469-cd06dc90042f', 'LENN8AU-ROJO-S', 200, 'ROJO', 'S', '2026-04-01 02:18:52.882348+00', '2026-04-01 02:18:52.882348+00', NULL, 3.97, 0, 16, 63.52, 'b1000000-0000-0000-0000-000000000003'),
	('b6185250-a5c7-4cc1-9dcd-3275d671a377', 'c61ee1d6-3a1b-49a4-8828-e765679ca135', 'LENWXD1-NEGRO-S', 200, 'NEGRO', 'S', '2026-04-01 02:18:52.921494+00', '2026-04-01 02:18:52.921494+00', NULL, 4.13, 0, 16, 66.08, 'b1000000-0000-0000-0000-000000000001'),
	('cdc5437d-1798-4cf5-99fb-a79835919afc', 'f2791aca-002d-40ed-8b51-8f64d7907ffb', 'LENDTD6-ROSA-S', 200, 'ROSA', 'S', '2026-04-01 02:18:52.951969+00', '2026-04-01 02:18:52.951969+00', NULL, 3.72, 0, 16, 59.52, 'b1000000-0000-0000-0000-000000000007'),
	('3e03b7ab-d823-4cf8-b0f2-34ba1f1357a8', '70781bbd-c9cb-410a-a775-76861d61373d', 'LENNNZ0-VERDE-S', 200, 'VERDE', 'S', '2026-04-01 02:18:52.979087+00', '2026-04-01 02:18:52.979087+00', NULL, 3.05, 0, 16, 48.8, 'b1000000-0000-0000-0000-000000000005'),
	('8139d4d9-3678-4367-849f-7cb382860ae3', 'b29d8738-02e6-43bc-b373-adbc0384c5bc', 'LENKCEW-NEGRO-S', 200, 'NEGRO', 'S', '2026-04-01 02:18:53.004662+00', '2026-04-01 02:18:53.004662+00', NULL, 3.87, 0, 16, 61.92, 'b1000000-0000-0000-0000-000000000001'),
	('75edc844-3663-4488-842a-6a418ad53a78', '666b667d-7910-46c7-9f19-8fdec2e828d3', 'LEN8U6V-NEGRO-M', 200, 'NEGRO', 'M', '2026-04-01 02:18:53.03173+00', '2026-04-01 02:18:53.03173+00', NULL, 2.78, 0, 16, 44.48, 'b1000000-0000-0000-0000-000000000001'),
	('93d793f2-ec8a-4577-98bf-0e83912a8448', '38ed1089-de94-4efc-b312-03cd4c66449f', 'LENTWY7-GUINDO-L', 200, 'GUINDO', 'L', '2026-04-01 02:18:53.070287+00', '2026-04-01 02:18:53.070287+00', NULL, 2.63, 0, 16, 42.08, 'b1000000-0000-0000-0000-000000000018'),
	('41d5fbb8-5d84-4c52-8447-c4936fd02814', '0429de2d-331a-4cf2-b605-d26077fe450e', 'LENX7OI-BLANCO-S', 230, 'BLANCO', 'S', '2026-04-01 02:18:53.119165+00', '2026-04-01 02:18:53.119165+00', NULL, 4.52, 0, 16, 72.32, 'b1000000-0000-0000-0000-000000000002');


--
-- Data for Name: inventory; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."inventory" ("variant_id", "stock", "updated_at") VALUES
	('68f2a6b1-d61f-4bbe-b5b0-9746458127f6', 0, '2026-03-29 02:14:00.420479+00'),
	('12c568bc-0b0b-4059-9516-fe7e55d0cedf', 0, '2026-03-29 02:15:18.941376+00'),
	('ccef7347-a0cb-409e-801f-de26537586ea', 1, '2026-03-23 15:03:27.736345+00'),
	('6b810cb5-7318-4015-a5bd-1286c398c91b', 1, '2026-03-23 15:03:27.736345+00'),
	('e9aa004d-189b-48e2-8fda-4c6e59fa1c0b', 2, '2026-03-23 15:03:27.736345+00'),
	('185ac2d3-e2d0-4b3a-a911-8f7ec76e7afd', 1, '2026-03-23 15:03:27.736345+00'),
	('60310dba-d89a-45ff-8548-439e5e4e352f', 1, '2026-03-23 15:03:27.736345+00'),
	('7eb81e6f-b178-4eab-91da-3b238c3d78a2', 1, '2026-03-23 15:03:27.736345+00'),
	('e5b4918e-05d8-4b5d-8b9f-2f4f7d91ade6', 1, '2026-03-23 15:03:27.736345+00'),
	('1959c594-90c0-4820-ab70-42d42ddec8cf', 1, '2026-03-23 15:03:27.736345+00'),
	('651212d2-2686-49e0-8d97-ab94010e7ac2', 1, '2026-03-23 15:03:27.736345+00'),
	('07ab3375-b54e-486a-90d5-42cc0a4d6df6', 1, '2026-03-23 15:03:27.736345+00'),
	('91746f67-0c4b-4e22-a2e1-4230671ce228', 1, '2026-03-23 15:03:27.736345+00'),
	('19872cdc-821e-44fb-8abd-e20148d201cb', 1, '2026-03-23 15:03:27.736345+00'),
	('861af664-c7fc-4f35-bbe9-43d4bd5ebb69', 1, '2026-03-23 15:03:27.736345+00'),
	('aabb3b7e-f7de-48a3-997f-50a62c84b43a', 1, '2026-03-23 15:03:27.736345+00'),
	('75b5b2a3-1dd5-4b17-989e-7e8edfd2d40a', 1, '2026-03-23 15:03:27.736345+00'),
	('eb39f9bd-254f-4f7d-87d3-3b6d611542ee', 1, '2026-03-23 15:03:27.736345+00'),
	('b849ee7b-8d0d-4c99-a287-153dd265763b', 1, '2026-03-23 15:03:27.736345+00'),
	('11dafbad-2647-46d1-a5cc-513fb096629f', 1, '2026-03-23 15:03:27.736345+00'),
	('e49c8e23-8a3a-42a2-924c-0c81b12ad944', 1, '2026-03-23 15:03:27.736345+00'),
	('fdda11af-8a47-4b7d-873d-d1f1d7b4ce5f', 1, '2026-03-23 15:03:27.736345+00'),
	('82a567d1-b597-4a14-9512-d4d339d1a097', 1, '2026-03-23 15:03:27.736345+00'),
	('038bb8f6-2b56-473b-bf96-de734a057b77', 1, '2026-03-23 15:03:27.736345+00'),
	('5907c6dd-85d7-48f9-bf32-104026979c4d', 1, '2026-03-23 15:03:27.736345+00'),
	('3ded1a86-0738-49bb-b6a5-cd45e3b96546', 1, '2026-03-23 15:03:27.736345+00'),
	('88c349ee-9228-4a47-b1db-4977527dcb76', 1, '2026-03-23 15:03:27.736345+00'),
	('26ee8fb9-3e28-47be-a3c7-dfad5582d6e0', 1, '2026-03-23 15:03:27.736345+00'),
	('604331e2-9a79-4ca5-9557-fe76b7fbf513', 1, '2026-03-23 15:03:27.736345+00'),
	('4885074e-17a6-4a19-af89-4ee652a4b442', 1, '2026-03-23 15:03:27.736345+00'),
	('91cac661-cc91-4ef7-b969-088e054d088d', 1, '2026-03-23 15:03:27.736345+00'),
	('66eafb1e-9459-43c3-8311-c6e721b8311f', 1, '2026-03-23 15:03:27.736345+00'),
	('78e83e7a-b8be-4b36-a31d-4ddba1b617f8', 1, '2026-03-23 15:03:27.736345+00'),
	('5394f1de-9a9c-46d5-9262-c23659e86fa0', 2, '2026-03-23 15:03:27.736345+00'),
	('e402c29f-b287-479b-bc54-50fcbf8a4d1b', 2, '2026-03-23 15:03:27.736345+00'),
	('cc6a73e8-7fe0-4539-800c-8ffbd71d0de9', 1, '2026-03-23 15:03:27.736345+00'),
	('8cc3ee29-6faa-4a7c-9260-44e0a5cc62d5', 1, '2026-03-23 15:03:27.736345+00'),
	('2c46d675-0513-4b00-9f61-7d9a8a414231', 1, '2026-03-23 15:03:27.736345+00'),
	('947a854e-113f-47ac-810c-23df0cabc950', 1, '2026-03-23 15:03:27.736345+00'),
	('e269876e-d9ae-451f-87d1-61a49695e1fb', 1, '2026-03-23 15:03:27.736345+00'),
	('957c66a2-a23c-474b-88c8-7060d4ea3502', 2, '2026-03-23 15:03:27.736345+00'),
	('eeae2a88-9009-421c-84ef-75dc1583ed26', 2, '2026-03-23 15:03:27.736345+00'),
	('1c7e38d8-083f-412f-b181-507af0990756', 1, '2026-03-23 15:03:27.736345+00'),
	('a495fe62-a092-4161-9826-4b4996f38d50', 1, '2026-03-23 15:03:27.736345+00'),
	('b22e91ec-4121-4fbf-838a-f9d21f03943c', 1, '2026-03-23 15:03:27.736345+00'),
	('758aa6c3-ba55-4ef2-ae09-8601896619ec', 1, '2026-03-23 15:03:27.736345+00'),
	('252d60c2-c0ff-4b06-91f2-7f9ca89dcece', 1, '2026-03-23 15:03:27.736345+00'),
	('ab60cca1-181e-4b53-bb80-ab306dced57b', 1, '2026-03-23 15:03:27.736345+00'),
	('0cb6d55d-3f5a-4ee7-b9c8-d67940e0d0e5', 1, '2026-03-23 15:03:27.736345+00'),
	('8da77b84-96c6-42cb-b063-a84fb549d65d', 1, '2026-03-23 15:03:27.736345+00'),
	('9ee786a5-5dd4-42b6-a5a3-472a0286817c', 1, '2026-03-23 15:03:27.736345+00'),
	('feba33f1-cb71-4849-8150-6b46cae9b4b1', 1, '2026-03-23 15:03:27.736345+00'),
	('3285a888-8c6c-4a1b-a0ee-227d5857b65e', 1, '2026-03-23 15:03:27.736345+00'),
	('be879cec-ae02-422a-a50d-3b58a729c0fc', 1, '2026-03-23 15:03:27.736345+00'),
	('d3f3facc-77f0-46e3-8e9a-83be54ee7310', 1, '2026-03-23 16:43:49.152233+00'),
	('7c9adfd3-4a0d-4ac3-8acd-d2dca09e07a3', 1, '2026-03-23 16:43:49.152233+00'),
	('6f205bcd-8c32-4d7a-af98-731270171883', 1, '2026-03-23 16:43:49.152233+00'),
	('9ec2620d-33fb-4d8b-b2ed-d4de018b89cf', 1, '2026-03-23 16:43:49.152233+00'),
	('50be62b9-be59-454d-ac33-9113d6dbc431', 1, '2026-03-23 16:43:49.152233+00'),
	('8959bb25-0608-4f72-8288-4e1722ea45c1', 1, '2026-03-23 16:43:49.152233+00'),
	('65d471bb-cba4-464a-a26a-06b8aba042d1', 1, '2026-03-23 16:43:49.152233+00'),
	('32599bcc-2455-4dce-8260-d917124ff2bf', 1, '2026-03-23 16:43:49.152233+00'),
	('7aca7a50-b155-48d7-9a7e-daf823401942', 1, '2026-03-23 16:43:49.152233+00'),
	('77bd181b-98f0-4332-9ac0-33bebb929619', 1, '2026-03-23 16:43:49.152233+00'),
	('c952c747-32c0-496f-80c8-7d631f349821', 1, '2026-03-23 16:43:49.152233+00'),
	('1b673074-2a34-4c95-84e4-7e051651fb67', 0, '2026-03-23 23:06:04.101771+00'),
	('e4d75502-70c8-49e0-aa0a-67d553ffec67', 1, '2026-03-23 23:07:04.050129+00'),
	('f310a353-37f8-4de6-beef-977714c72c2e', 0, '2026-03-23 23:24:20.008909+00'),
	('f0cb6f6a-e053-46e6-bb67-aea07091eb97', 1, '2026-03-27 12:59:17.367203+00'),
	('177afa1a-f048-47ab-941f-53a70b4030ab', 1, '2026-03-27 12:59:17.367203+00'),
	('e0f74ad0-838c-4430-b5a9-594a7b663318', 1, '2026-03-27 12:59:17.367203+00'),
	('040731ff-447c-4fbc-8aeb-4055487f17f4', 1, '2026-03-27 12:59:17.367203+00'),
	('417f9b96-9008-4587-97ba-1845609e7842', 1, '2026-03-27 12:59:17.367203+00'),
	('4f88cda0-1c74-4a65-b5c8-4ed8c06881f6', 1, '2026-03-27 12:59:17.367203+00'),
	('ae875384-e917-4bf2-8390-ca7ce0287032', 1, '2026-03-27 12:59:17.367203+00'),
	('5b96f333-18eb-43d5-a448-7781c2f1a53f', 1, '2026-03-27 12:59:17.367203+00'),
	('6bb1348b-d8ab-4c3b-8479-db8978c5cdb6', 1, '2026-03-27 12:59:17.367203+00'),
	('a0fa1635-c8fc-4713-a869-8502dbc041f9', 1, '2026-03-27 12:59:17.367203+00'),
	('f8d25909-538b-4864-b67e-179016e38e08', 1, '2026-03-27 12:59:17.367203+00'),
	('a30c26e5-23d3-479d-a63d-1b4e489cd262', 1, '2026-03-27 12:59:17.367203+00'),
	('8e03135d-8327-447b-bc14-31718d1e9dfd', 1, '2026-03-27 12:59:17.367203+00'),
	('1ea728ab-f2a7-40ca-b50a-9daf8f4e702b', 1, '2026-03-27 12:59:17.367203+00'),
	('9c2ef179-dbc3-469c-ad3e-975f9638c77a', 1, '2026-03-27 12:59:17.367203+00'),
	('0da344d6-fae0-41b2-a52d-1bda4e84ad98', 1, '2026-03-27 12:59:17.367203+00'),
	('22f28e23-85fa-4a2f-9eb2-735e524ed7c8', 1, '2026-03-27 12:59:17.367203+00'),
	('5a1e074c-52ce-419e-96db-b07d02cea9c1', 1, '2026-03-27 12:59:17.367203+00'),
	('950f4016-24a6-4ce5-8cd6-05cd946d2eea', 1, '2026-03-27 12:59:17.367203+00'),
	('07946f62-db37-484f-868f-007169a808fa', 1, '2026-03-27 12:59:17.367203+00'),
	('8cbee79d-4c5b-4056-b7e0-dc8939763d7e', 1, '2026-03-27 12:59:17.367203+00'),
	('4f2a021a-5052-440d-b590-22422c2783d7', 1, '2026-03-27 12:59:17.367203+00'),
	('01732658-7f88-44b2-b47d-c68e8875dda6', 1, '2026-03-27 12:59:17.367203+00'),
	('1d62e8f8-7e5c-4d2a-a4c2-f15aa836c420', 1, '2026-03-27 12:59:17.367203+00'),
	('71242d44-cbd3-4085-98a6-55a95bc07c6b', 1, '2026-03-27 12:59:17.367203+00'),
	('c20e0f7e-4f84-49ed-a3d9-d8303f6204fa', 0, '2026-03-29 02:27:36.568433+00'),
	('bea60aed-f1a7-45bf-bac8-e74e132231e2', 0, '2026-03-29 02:28:54.790898+00'),
	('ed839953-0f0b-4311-ba13-9d0d73e7f668', 1, '2026-04-01 14:35:17.333065+00'),
	('9c4b16f5-4709-44a3-83b4-d57e44f53a2c', 0, '2026-03-29 02:47:57.667621+00'),
	('959be026-d010-4494-8fb7-bd0f03c1ef8d', 0, '2026-03-29 17:09:00.282745+00'),
	('497c0c42-703f-4610-ab24-61248951f390', 0, '2026-03-29 18:06:57.505537+00'),
	('e9cf68a9-6ec1-4242-b618-7ca8b9c12c1e', 0, '2026-03-29 19:01:04.297347+00'),
	('66cbab15-fcb9-4f02-ad25-524c5703b7a8', 1, '2026-03-29 21:02:42.399274+00'),
	('e5ec318e-a4e8-4358-a8dc-0b3af09468c1', 1, '2026-03-29 21:02:42.399274+00'),
	('81896dde-77ea-431a-a2a6-c69670165873', 1, '2026-03-29 21:02:42.399274+00'),
	('12f75a26-50bb-481e-a768-28b0f0cc8dff', 1, '2026-03-29 21:02:42.399274+00'),
	('e9f04402-ddee-4695-aec3-6c6dca2766ea', 1, '2026-03-29 21:02:42.399274+00'),
	('c7b46a6a-cf16-4b11-bf31-6bb7838eb891', 1, '2026-03-29 21:02:42.399274+00'),
	('9955f0b1-cc00-4abb-8390-9d0e7f9255e4', 1, '2026-03-29 21:02:42.399274+00'),
	('2d6ffd23-5866-431d-993e-f9165f780b71', 1, '2026-03-29 21:02:42.399274+00'),
	('91b044e7-63e6-43b8-989a-f4064a69cf47', 1, '2026-03-29 21:02:42.399274+00'),
	('407ebf95-ef6d-4932-8c95-1d926438c620', 1, '2026-03-29 21:02:42.399274+00'),
	('1d5232d8-d75b-47e3-94b4-15bf00215375', 1, '2026-03-29 21:02:42.399274+00'),
	('2566a6ca-1824-46da-9f60-d4a48a1c9d07', 1, '2026-03-29 21:02:42.399274+00'),
	('4f757aa1-7393-4845-81ea-a2a3885dd374', 1, '2026-03-29 21:02:42.399274+00'),
	('ecccf587-6c2e-4bfd-87c3-b1596ff3cbd1', 1, '2026-03-29 21:02:42.399274+00'),
	('a1d0adf5-029a-411e-beb0-b326415d3927', 1, '2026-03-29 21:02:42.399274+00'),
	('bb7d7dd2-3942-4723-8df8-a9efcbd91ba1', 1, '2026-03-29 21:02:42.399274+00'),
	('27571329-6307-46bf-b184-f967f8311547', 1, '2026-03-29 21:02:42.399274+00'),
	('a5d40599-65f2-4b2d-9cb1-f14be89e6848', 1, '2026-03-29 21:02:42.399274+00'),
	('a5ee6eeb-ef5f-44d9-a885-5769041a5cab', 1, '2026-03-29 21:02:42.399274+00'),
	('ea8ea87d-4720-4a4d-ae4d-aec8e3baf267', 1, '2026-03-29 21:02:42.399274+00'),
	('d8d49d0f-1f54-4b48-9199-b4f5d4931025', 1, '2026-03-29 21:02:42.399274+00'),
	('e7aa2e4d-9719-4591-9706-8fc9c8332a99', 1, '2026-03-29 21:02:42.399274+00'),
	('6a129013-db86-477f-b0d2-efe6b60bcfe8', 1, '2026-03-29 21:02:42.399274+00'),
	('47bbf68f-17da-4d5b-8beb-74a3810e9d4d', 1, '2026-03-29 21:02:42.399274+00'),
	('7b7aee38-988e-46f0-b2b9-fda5e0b517b0', 1, '2026-03-29 21:02:42.399274+00'),
	('98666afb-4e09-4206-8ea7-69d8345f25b3', 1, '2026-03-29 21:02:42.399274+00'),
	('cf9c484d-4848-4c19-8d21-4ba284205f5d', 1, '2026-03-29 21:02:42.399274+00'),
	('d9679a92-054b-435f-8628-26405ec015af', 1, '2026-03-29 21:02:42.399274+00'),
	('48c23d49-0a2d-4cb8-a33d-65afcc145d10', 1, '2026-03-29 21:02:42.399274+00'),
	('ff22c827-0162-4b68-b43d-1c1a93f00630', 1, '2026-03-29 21:02:42.399274+00'),
	('8ea9b39e-9f87-4ca7-a378-f1fc7b4dad38', 1, '2026-03-29 23:12:41.010521+00'),
	('19815bd2-0fff-46bc-abff-f8a4aeac1694', 1, '2026-03-29 23:12:41.010521+00'),
	('60b18f19-0739-43ea-9f0a-dc03b710c01d', 1, '2026-03-29 23:12:41.010521+00'),
	('ba78ff8e-d801-4a7a-bdf1-953bb8ff9937', 1, '2026-03-29 23:12:41.010521+00'),
	('5df8dc91-66b2-4341-8838-e69867bf54cf', 1, '2026-03-29 23:12:41.010521+00'),
	('0cb5dff0-95a4-465e-b981-1013b712a481', 1, '2026-03-29 23:12:41.010521+00'),
	('6b64c6d1-e86b-4938-ac42-b7a59a738d2e', 1, '2026-03-29 23:12:41.010521+00'),
	('9d6e94f2-291f-4037-b549-fdbbbd86e761', 1, '2026-03-29 23:12:41.010521+00'),
	('b57c61ab-11fd-44b4-859d-97c4c325c389', 2, '2026-03-30 13:48:33.714342+00');


--
-- Data for Name: inventory_movements; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."inventory_movements" ("id", "variant_id", "type", "quantity", "reference_id", "created_at") VALUES
	('bf153584-45f8-4193-902e-23dbbce4e56b', 'ccef7347-a0cb-409e-801f-de26537586ea', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('50108e10-d098-40ce-8541-1c5ea4928abd', '6b810cb5-7318-4015-a5bd-1286c398c91b', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('5e603c99-ff05-44b2-b560-31e48f30f01c', 'e9aa004d-189b-48e2-8fda-4c6e59fa1c0b', 'RESTOCK', 2, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('ae7bf4c0-b1e7-4fe9-bc1d-e5a5a2138556', '185ac2d3-e2d0-4b3a-a911-8f7ec76e7afd', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('f3afcf36-a78e-474e-b9cd-9792f45d1796', '60310dba-d89a-45ff-8548-439e5e4e352f', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('7c7a0363-e50b-43df-b2cf-cec6d24f9bbd', '7eb81e6f-b178-4eab-91da-3b238c3d78a2', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('a14ac73a-8dd9-4e87-900c-b2a0824e7b0e', 'e5b4918e-05d8-4b5d-8b9f-2f4f7d91ade6', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('74851883-bbe8-4338-8119-cb7e940b2c4f', '1959c594-90c0-4820-ab70-42d42ddec8cf', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('cd2acd88-aa11-4f2f-ad1c-3e317c0b322b', '651212d2-2686-49e0-8d97-ab94010e7ac2', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('5c30e6ae-8e31-4cd7-81fc-140902091e85', '07ab3375-b54e-486a-90d5-42cc0a4d6df6', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('c54f5f58-c727-46ea-9fd6-5406ae7c8342', '91746f67-0c4b-4e22-a2e1-4230671ce228', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('830d07fc-a35c-46ac-89da-47579c84a84f', 'ed839953-0f0b-4311-ba13-9d0d73e7f668', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('d2b3b3bb-8b23-4e98-9fa3-088f1c7c277a', '19872cdc-821e-44fb-8abd-e20148d201cb', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('5228bb96-fa21-4a71-a5bc-2bc19a3548f0', '861af664-c7fc-4f35-bbe9-43d4bd5ebb69', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('4c41a4c8-584e-41c0-82e0-45a5c817a3d5', 'aabb3b7e-f7de-48a3-997f-50a62c84b43a', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('24bd8c58-6f25-466d-98be-15a02c926865', '75b5b2a3-1dd5-4b17-989e-7e8edfd2d40a', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('dc9ea22b-a195-48fa-ae78-bb19eecbd857', 'eb39f9bd-254f-4f7d-87d3-3b6d611542ee', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('a5a8edee-2061-41bc-a306-929aab602403', 'b849ee7b-8d0d-4c99-a287-153dd265763b', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('92a0984c-562b-4242-a298-828dab241165', '11dafbad-2647-46d1-a5cc-513fb096629f', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('5047dcc4-31bb-4507-a330-e451d1793e65', 'e49c8e23-8a3a-42a2-924c-0c81b12ad944', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('2082408e-3377-4caf-ab95-3022adf46064', 'fdda11af-8a47-4b7d-873d-d1f1d7b4ce5f', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('ab9013a0-3f5c-4953-bc16-ae1a0b3f28cc', '82a567d1-b597-4a14-9512-d4d339d1a097', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('9832959d-8e31-4350-b0cf-61ceb2024909', '038bb8f6-2b56-473b-bf96-de734a057b77', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('a0f7f953-f34b-401a-a77c-380099e8c9c6', '5907c6dd-85d7-48f9-bf32-104026979c4d', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('79853466-1062-457d-808c-84e87eed8cd0', '3ded1a86-0738-49bb-b6a5-cd45e3b96546', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('51503875-a71b-41c3-a0a3-21742646c874', '88c349ee-9228-4a47-b1db-4977527dcb76', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('0af35741-6477-4633-b93f-d46bc0320d52', '26ee8fb9-3e28-47be-a3c7-dfad5582d6e0', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('87f28505-6919-46f4-896e-a52b4e908085', '604331e2-9a79-4ca5-9557-fe76b7fbf513', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('7d16b15b-8817-480e-bf13-7190faa36e92', '4885074e-17a6-4a19-af89-4ee652a4b442', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('ed17ad46-1e0c-4af1-b26a-96c33f1d889d', '91cac661-cc91-4ef7-b969-088e054d088d', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('843aaa6b-a298-429b-89f2-19e8154b9d0c', '66eafb1e-9459-43c3-8311-c6e721b8311f', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('df62e729-bf82-4b16-b17b-9c1af9fedece', '78e83e7a-b8be-4b36-a31d-4ddba1b617f8', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('a9533713-210e-4813-be5c-723613431716', '5394f1de-9a9c-46d5-9262-c23659e86fa0', 'RESTOCK', 2, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('9a3596b0-302d-4aef-9ac1-a1c89cdfca6d', 'e402c29f-b287-479b-bc54-50fcbf8a4d1b', 'RESTOCK', 2, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('40276d0d-b29a-46e8-9d1f-f2f7d9a4ce05', 'cc6a73e8-7fe0-4539-800c-8ffbd71d0de9', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('ed004599-01f1-464c-a568-eca920126c16', '8cc3ee29-6faa-4a7c-9260-44e0a5cc62d5', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('be203afd-ad52-4abd-8b2f-61b3d532d243', '2c46d675-0513-4b00-9f61-7d9a8a414231', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('03d4666f-0697-47f9-b7b2-4dd4fb88e8bc', '947a854e-113f-47ac-810c-23df0cabc950', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('76ad6d82-8f9c-4163-a0ab-c4b500380415', 'e269876e-d9ae-451f-87d1-61a49695e1fb', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('c8ab3382-7151-4713-bd69-cfc5461ca030', '957c66a2-a23c-474b-88c8-7060d4ea3502', 'RESTOCK', 2, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('7ae743f7-c5f1-49e7-b0f3-dbc67040c6f5', 'eeae2a88-9009-421c-84ef-75dc1583ed26', 'RESTOCK', 2, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('f0223562-ae61-47c8-9bc1-ee97421fa2a0', '1c7e38d8-083f-412f-b181-507af0990756', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('eb6924ee-0f61-47fa-85f3-4ed30b4bd930', 'a495fe62-a092-4161-9826-4b4996f38d50', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('e3b1a51e-f02e-4c00-ab6e-d4590a8d4683', 'b22e91ec-4121-4fbf-838a-f9d21f03943c', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('1dfd3d9f-6e13-4331-9e1a-cf92d3ee4447', '758aa6c3-ba55-4ef2-ae09-8601896619ec', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('21cdfed2-2244-4c56-b6f3-c71663f55f9a', '252d60c2-c0ff-4b06-91f2-7f9ca89dcece', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('52807801-fafc-47f4-9794-fce103a13481', 'ab60cca1-181e-4b53-bb80-ab306dced57b', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('a58e005b-befe-4f90-915d-d5f5fca1c467', 'f310a353-37f8-4de6-beef-977714c72c2e', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('db82546d-0b9f-4164-badc-d0e696ae3ff6', '0cb6d55d-3f5a-4ee7-b9c8-d67940e0d0e5', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('f0566a1e-b5a4-462d-b500-a68ddeff6706', '8da77b84-96c6-42cb-b063-a84fb549d65d', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('35927e25-5049-4020-8014-ca700b0fa49e', '9ee786a5-5dd4-42b6-a5a3-472a0286817c', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('742a1f66-151e-4a8b-bfc9-78d0ca9146df', 'feba33f1-cb71-4849-8150-6b46cae9b4b1', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('d32c1c5a-6701-4767-8a8d-51f79a739bf4', '3285a888-8c6c-4a1b-a0ee-227d5857b65e', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('624849dd-2c5e-4606-acab-6a288efbc7bf', 'be879cec-ae02-422a-a50d-3b58a729c0fc', 'RESTOCK', 1, 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2026-03-23 15:03:27.736345+00'),
	('3e608657-9a0e-4d46-88e4-b6317be10482', 'd3f3facc-77f0-46e3-8e9a-83be54ee7310', 'RESTOCK', 1, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('e4bf9d9a-8110-4261-a8cb-8313a69c3f97', '7c9adfd3-4a0d-4ac3-8acd-d2dca09e07a3', 'RESTOCK', 1, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('5647900b-1783-44eb-b094-8c6296904867', '6f205bcd-8c32-4d7a-af98-731270171883', 'RESTOCK', 1, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('b0e07890-1f40-4602-81c6-7fbb02928edf', '9ec2620d-33fb-4d8b-b2ed-d4de018b89cf', 'RESTOCK', 1, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('9c985245-a9f6-4411-ae69-cdc922dbc9ad', 'e4d75502-70c8-49e0-aa0a-67d553ffec67', 'RESTOCK', 2, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('699d682f-d827-4949-b6f6-41d16522537a', '50be62b9-be59-454d-ac33-9113d6dbc431', 'RESTOCK', 1, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('d10fb564-68d4-4479-a598-95c446905dd3', '8959bb25-0608-4f72-8288-4e1722ea45c1', 'RESTOCK', 1, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('0d35f486-f6c2-4521-a323-b044915ec933', '65d471bb-cba4-464a-a26a-06b8aba042d1', 'RESTOCK', 1, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('7a04d8e8-0d25-4b84-9bf9-fec8a930a6cc', '32599bcc-2455-4dce-8260-d917124ff2bf', 'RESTOCK', 1, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('49bb09db-1aea-4cac-a7f1-024c0524084f', '7aca7a50-b155-48d7-9a7e-daf823401942', 'RESTOCK', 1, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('cbefefe0-4e5d-4a60-b8f7-1bebddfb0ec5', '1b673074-2a34-4c95-84e4-7e051651fb67', 'RESTOCK', 1, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('b148465f-46e3-4bdf-ae83-0d2263576e54', '77bd181b-98f0-4332-9ac0-33bebb929619', 'RESTOCK', 1, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('afb52bfc-4c73-41f3-ac0f-2f4b7d78cc29', 'c952c747-32c0-496f-80c8-7d631f349821', 'RESTOCK', 1, 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '2026-03-23 16:43:49.152233+00'),
	('ed922c36-55f6-43c3-9d90-b09cb5db84be', '1b673074-2a34-4c95-84e4-7e051651fb67', 'SALE', 1, '9a375817-38f2-483e-947a-57bc1dcf31f1', '2026-03-23 23:06:04.101771+00'),
	('7efdc609-4808-4ed6-82fe-f16a6ed61664', 'e4d75502-70c8-49e0-aa0a-67d553ffec67', 'SALE', 1, 'e5ecdb16-a2c2-4f11-8df2-96833095fd21', '2026-03-23 23:07:04.050129+00'),
	('6633ad7d-c2d4-4070-b687-c47a22181ad5', 'f310a353-37f8-4de6-beef-977714c72c2e', 'SALE', 1, '8b393753-8e03-4489-a393-109ae0d1203b', '2026-03-23 23:24:20.008909+00'),
	('ce29ac43-2733-4669-a24e-9f7e9ebbbb83', 'f0cb6f6a-e053-46e6-bb67-aea07091eb97', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('de9f4be6-2b1c-4000-af61-9c97c96f0a0f', '177afa1a-f048-47ab-941f-53a70b4030ab', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('a04968aa-4528-4e85-8a71-28d96faeaa3f', 'e0f74ad0-838c-4430-b5a9-594a7b663318', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('48b1ca2a-efad-4731-b579-3d1dda129ba7', '040731ff-447c-4fbc-8aeb-4055487f17f4', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('9f08d3e9-2aad-49b4-8e6e-8ff85645352b', '417f9b96-9008-4587-97ba-1845609e7842', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('4f69d963-d451-4516-95fe-b9e620d998e9', '4f88cda0-1c74-4a65-b5c8-4ed8c06881f6', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('7c818824-9830-4978-813d-ae91fec96c77', 'ae875384-e917-4bf2-8390-ca7ce0287032', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('b69b788c-e86a-4097-a3d3-3de95e44b1ee', '5b96f333-18eb-43d5-a448-7781c2f1a53f', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('3a65fe1c-0b79-4ae0-bcd7-51b8ebf11cdf', '6bb1348b-d8ab-4c3b-8479-db8978c5cdb6', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('5824c106-b46a-486a-8d83-facf5710bbc2', 'a0fa1635-c8fc-4713-a869-8502dbc041f9', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('ff0d9957-f08a-4913-97aa-4fe0a47af008', 'f8d25909-538b-4864-b67e-179016e38e08', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('8466024c-acf0-4a96-a763-71e0903ccf75', 'a30c26e5-23d3-479d-a63d-1b4e489cd262', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('499cefb6-4e73-4543-90eb-44868ac35cf4', '8e03135d-8327-447b-bc14-31718d1e9dfd', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('cd25c96c-63a9-4c61-a050-6c6ee3acec8e', '1ea728ab-f2a7-40ca-b50a-9daf8f4e702b', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('aa0caaf0-1a0f-40e6-ac7b-bf2a6ea76eab', '9c2ef179-dbc3-469c-ad3e-975f9638c77a', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('029d633e-a7b0-435f-8d8d-57a466d6a0ef', '0da344d6-fae0-41b2-a52d-1bda4e84ad98', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('ae498ed4-10ce-483c-8c04-5152f34eb048', '22f28e23-85fa-4a2f-9eb2-735e524ed7c8', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('42975d91-b8f8-4aff-b886-eb21933fa7e9', '5a1e074c-52ce-419e-96db-b07d02cea9c1', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('06ab6b0c-e846-4261-af66-23fe41948d8d', '950f4016-24a6-4ce5-8cd6-05cd946d2eea', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('abb247de-bb9f-41c8-905e-eda4dcf11442', '07946f62-db37-484f-868f-007169a808fa', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('11a75bdc-9611-4943-ae4a-5f54467130d5', '8cbee79d-4c5b-4056-b7e0-dc8939763d7e', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('90eb9d37-35a5-4580-b016-4960273f283b', '4f2a021a-5052-440d-b590-22422c2783d7', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('319854c1-b042-4aa8-8ccc-74300af785e7', 'e9cf68a9-6ec1-4242-b618-7ca8b9c12c1e', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('c4d3138f-3ced-4069-bfc6-49cfb29106d8', '01732658-7f88-44b2-b47d-c68e8875dda6', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('47f5d113-3de6-4e68-a06d-ebab79268d32', '497c0c42-703f-4610-ab24-61248951f390', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('86274590-8e35-44d1-b92e-29a0db917d86', '959be026-d010-4494-8fb7-bd0f03c1ef8d', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('37215f39-8fe2-488c-ae5b-b668c175989e', 'bea60aed-f1a7-45bf-bac8-e74e132231e2', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('19f65086-5076-4e87-a238-3bc3d5cd59a2', 'c20e0f7e-4f84-49ed-a3d9-d8303f6204fa', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('675ca05f-6cbb-46d4-87ca-0913e1395533', '12c568bc-0b0b-4059-9516-fe7e55d0cedf', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('baa87c2b-6510-49b8-98f3-434940bbc182', '9c4b16f5-4709-44a3-83b4-d57e44f53a2c', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('483c7ad5-e917-47a0-adf0-0e1221158cd2', '68f2a6b1-d61f-4bbe-b5b0-9746458127f6', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('3a6aad1e-addf-4891-b79b-8a80179a5e02', '1d62e8f8-7e5c-4d2a-a4c2-f15aa836c420', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('0a9e7a86-4392-4edb-8956-83799e43b47d', '71242d44-cbd3-4085-98a6-55a95bc07c6b', 'RESTOCK', 1, '496c3e6e-7737-402b-a428-7669ff359664', '2026-03-27 12:59:17.367203+00'),
	('083dd8e6-426c-46ed-a3f5-e9ad102d8b5d', '68f2a6b1-d61f-4bbe-b5b0-9746458127f6', 'SALE', 1, 'bb68ee59-49e6-4e28-94c7-ca50f7ac0524', '2026-03-29 02:14:00.420479+00'),
	('2a1a2a7f-4037-488d-9eee-4adaca19a2d0', '12c568bc-0b0b-4059-9516-fe7e55d0cedf', 'SALE', 1, '6464c6c9-b594-4d28-bfaf-0636f9f723bd', '2026-03-29 02:15:18.941376+00'),
	('ca5d20c5-dec9-44f2-a6de-aa57f2bb7489', 'c20e0f7e-4f84-49ed-a3d9-d8303f6204fa', 'SALE', 1, '2b399fef-6eb9-4894-8204-b3c8dbbe288c', '2026-03-29 02:27:36.568433+00'),
	('26f97ef6-9482-41cc-8e86-77103d4fdf4a', 'bea60aed-f1a7-45bf-bac8-e74e132231e2', 'SALE', 1, '943b197a-05ae-40b5-b997-fedc9d0acd4a', '2026-03-29 02:28:54.790898+00'),
	('ae269dd9-2b9f-40d7-b078-286c02622f1c', '9c4b16f5-4709-44a3-83b4-d57e44f53a2c', 'SALE', 1, 'bebfdf14-fc58-4d3d-abb9-09900662093f', '2026-03-29 02:37:21.65901+00'),
	('4f3f9ff1-cfc6-4591-90d5-e80a9065446b', '9c4b16f5-4709-44a3-83b4-d57e44f53a2c', 'RETURN', 1, 'bebfdf14-fc58-4d3d-abb9-09900662093f', '2026-03-29 02:37:54.343939+00'),
	('a024f7f2-79d4-4a7d-9c56-449273931bec', '9c4b16f5-4709-44a3-83b4-d57e44f53a2c', 'SALE', 1, 'bb8f724b-9996-4eef-b273-f944247d9f15', '2026-03-29 02:46:37.172643+00'),
	('518f4585-81a0-4694-8167-6520d78dcebe', '9c4b16f5-4709-44a3-83b4-d57e44f53a2c', 'RETURN', 1, 'bb8f724b-9996-4eef-b273-f944247d9f15', '2026-03-29 02:46:59.107498+00'),
	('7615c8af-479c-45dd-befa-2088f53110a2', '9c4b16f5-4709-44a3-83b4-d57e44f53a2c', 'SALE', 1, '1c528ce4-19b3-412a-a167-ea991921e463', '2026-03-29 02:47:57.667621+00'),
	('9706aaea-0d54-4fcb-a249-a590766363da', '959be026-d010-4494-8fb7-bd0f03c1ef8d', 'SALE', 1, '785f3cb1-992d-4e6c-9de4-f754b8922df6', '2026-03-29 17:09:00.282745+00'),
	('9328a430-a7ac-4b67-932b-066bb1f0db27', '497c0c42-703f-4610-ab24-61248951f390', 'SALE', 1, '02924c08-e80c-4fa9-85a6-a823f44b1ab0', '2026-03-29 18:06:57.505537+00'),
	('c088eaee-e7bd-4647-aa5b-10ebbd5dd0da', 'e9cf68a9-6ec1-4242-b618-7ca8b9c12c1e', 'SALE', 1, 'a80509d2-1f82-4c58-b201-a5a48770e667', '2026-03-29 19:01:04.297347+00'),
	('1821823d-d471-4498-9c83-30742335e71c', '66cbab15-fcb9-4f02-ad25-524c5703b7a8', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('bbdc559e-7737-4c52-8099-e5e39e093715', 'e5ec318e-a4e8-4358-a8dc-0b3af09468c1', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('eba46867-bb9a-4c32-95d0-4e17c58f3f7a', '81896dde-77ea-431a-a2a6-c69670165873', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('8748d737-b34b-4bd3-bfcb-4a93abb64a24', '12f75a26-50bb-481e-a768-28b0f0cc8dff', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('131090e7-bb56-4b0c-89e1-fd675870488a', 'e9f04402-ddee-4695-aec3-6c6dca2766ea', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('797301bb-4040-4045-8d09-2ebe085cd969', 'c7b46a6a-cf16-4b11-bf31-6bb7838eb891', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('5facc843-34c7-46ee-bcb8-fc9af1ccaa00', '9955f0b1-cc00-4abb-8390-9d0e7f9255e4', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('0b4db7d8-4e13-4d3c-81b1-8af3aa9addd6', '2d6ffd23-5866-431d-993e-f9165f780b71', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('a6c6391a-c65b-42db-bac2-5c9107b3a8ee', '91b044e7-63e6-43b8-989a-f4064a69cf47', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('b8048994-039d-4f3b-a313-356f2892b1c8', '407ebf95-ef6d-4932-8c95-1d926438c620', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('a597ac56-a5ad-445d-8efe-cb1aaecc6ef4', '1d5232d8-d75b-47e3-94b4-15bf00215375', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('01b3fba3-0a95-47b5-841a-10a3e2fdef1c', '2566a6ca-1824-46da-9f60-d4a48a1c9d07', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('1f7cfcdb-78c6-445a-a56f-826db845a496', '4f757aa1-7393-4845-81ea-a2a3885dd374', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('48273d55-604a-494c-a8bb-84e7e5929232', 'ecccf587-6c2e-4bfd-87c3-b1596ff3cbd1', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('a5707be7-4a16-4dbd-84b6-bb8ddddc5941', 'a1d0adf5-029a-411e-beb0-b326415d3927', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('5c2f52d8-d11c-413c-b4bf-29774c0e2c45', 'bb7d7dd2-3942-4723-8df8-a9efcbd91ba1', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('90e34bb1-3bef-4af2-9bdd-541f05df36b8', '27571329-6307-46bf-b184-f967f8311547', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('859b696c-7e6e-4012-a294-910a283713c8', 'a5d40599-65f2-4b2d-9cb1-f14be89e6848', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('4ed2fa8c-57ef-45e4-891c-f18680424fab', 'a5ee6eeb-ef5f-44d9-a885-5769041a5cab', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('a08fcb4b-1908-4b28-92e7-70b653335132', 'ea8ea87d-4720-4a4d-ae4d-aec8e3baf267', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('39b26516-6090-4562-95d9-057d8d6d41f8', 'd8d49d0f-1f54-4b48-9199-b4f5d4931025', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('f5c24dc5-ceb5-4a20-80c4-e2234c1d3604', 'e7aa2e4d-9719-4591-9706-8fc9c8332a99', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('9fde7de8-8de0-474d-a621-f927eab8930b', '6a129013-db86-477f-b0d2-efe6b60bcfe8', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('cee85ebf-2ad9-4318-8069-d696e68a4bf6', '47bbf68f-17da-4d5b-8beb-74a3810e9d4d', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('bf6e99eb-8043-41eb-a367-15e683350d4f', '7b7aee38-988e-46f0-b2b9-fda5e0b517b0', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('6bf1f142-34f9-4188-8675-1de533486eb8', '98666afb-4e09-4206-8ea7-69d8345f25b3', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('26df92a2-b352-4be2-8119-bc9c776099f3', 'cf9c484d-4848-4c19-8d21-4ba284205f5d', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('9481600f-55a0-4e61-bacf-f936bf153585', 'd9679a92-054b-435f-8628-26405ec015af', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('57fc72f3-a473-4c8a-8196-de5a886a2e6a', '48c23d49-0a2d-4cb8-a33d-65afcc145d10', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('f288388d-299a-4860-a82b-a4f34a1356cd', 'ff22c827-0162-4b68-b43d-1c1a93f00630', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('49616f78-2732-462a-8406-dc1d4a02e109', 'b57c61ab-11fd-44b4-859d-97c4c325c389', 'RESTOCK', 1, 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2026-03-29 21:02:42.399274+00'),
	('aafee15c-d34f-4fd7-9465-4f4aa17534d1', '8ea9b39e-9f87-4ca7-a378-f1fc7b4dad38', 'RESTOCK', 1, '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '2026-03-29 23:12:41.010521+00'),
	('d02907f1-d076-434a-8594-dab80ed4cb4a', '19815bd2-0fff-46bc-abff-f8a4aeac1694', 'RESTOCK', 1, '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '2026-03-29 23:12:41.010521+00'),
	('975ea75c-088e-43fb-9460-ca57890412cb', '60b18f19-0739-43ea-9f0a-dc03b710c01d', 'RESTOCK', 1, '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '2026-03-29 23:12:41.010521+00'),
	('7015ba7b-b152-47a0-b57b-ed77cf354f39', 'ba78ff8e-d801-4a7a-bdf1-953bb8ff9937', 'RESTOCK', 1, '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '2026-03-29 23:12:41.010521+00'),
	('1e7c8b67-48dd-4761-9381-1a18b07ed352', '5df8dc91-66b2-4341-8838-e69867bf54cf', 'RESTOCK', 1, '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '2026-03-29 23:12:41.010521+00'),
	('a41dc2f1-9ea6-452d-aacd-bffdbf04b5b6', '0cb5dff0-95a4-465e-b981-1013b712a481', 'RESTOCK', 1, '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '2026-03-29 23:12:41.010521+00'),
	('762b88e8-96c7-44bf-8f0b-f1f4258d6687', '6b64c6d1-e86b-4938-ac42-b7a59a738d2e', 'RESTOCK', 1, '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '2026-03-29 23:12:41.010521+00'),
	('5fa2fe6e-8782-44a5-a5b8-7bf875046bfc', '9d6e94f2-291f-4037-b549-fdbbbd86e761', 'RESTOCK', 1, '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '2026-03-29 23:12:41.010521+00'),
	('0452affc-6921-4754-a2d1-faec49f471a6', 'ed839953-0f0b-4311-ba13-9d0d73e7f668', 'SALE', 1, '88003a18-6096-4d4c-974c-f62ea9b2108b', '2026-03-30 13:38:19.91183+00'),
	('a8c6b1fc-0c2a-4696-a7bb-9eacd876337f', 'b57c61ab-11fd-44b4-859d-97c4c325c389', 'RESTOCK', 1, '333d3e81-1e71-4e5e-aafc-62b98aef2a88', '2026-03-30 13:48:33.714342+00'),
	('42fcefd7-bd8c-41e6-8a94-9376357f74fa', 'ed839953-0f0b-4311-ba13-9d0d73e7f668', 'RETURN', 1, '88003a18-6096-4d4c-974c-f62ea9b2108b', '2026-04-01 14:35:17.333065+00');


--
-- Data for Name: sales; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."sales" ("id", "customer_id", "total", "created_at", "updated_at", "status", "discount", "shipping", "tags", "note", "payment_method", "payment_status", "amount_paid") VALUES
	('e5ecdb16-a2c2-4f11-8df2-96833095fd21', '31000000-0000-0000-0000-000000000001', 300, '2026-03-23 23:07:03.88464+00', '2026-03-23 23:07:03.88464+00', 'COMPLETED', 0, 0, '{"En Tienda"}', NULL, 'QR', 'PAID', 300),
	('8b393753-8e03-4489-a393-109ae0d1203b', 'af4592a3-6850-4bcd-a3f7-bb720af2edd3', 340, '2026-03-23 23:24:19.958525+00', '2026-03-23 23:24:19.958525+00', 'COMPLETED', 0, 20, '{"En Tienda"}', NULL, 'Efectivo', 'PARTIAL', 100),
	('9a375817-38f2-483e-947a-57bc1dcf31f1', 'af4592a3-6850-4bcd-a3f7-bb720af2edd3', 280, '2026-03-23 23:06:04.031972+00', '2026-03-24 16:35:00.09912+00', 'COMPLETED', 20, 0, '{"En Tienda"}', NULL, 'QR', 'PAID', 280),
	('bb68ee59-49e6-4e28-94c7-ca50f7ac0524', 'af4592a3-6850-4bcd-a3f7-bb720af2edd3', 220, '2026-03-29 02:14:00.398872+00', '2026-03-29 02:14:00.398872+00', 'COMPLETED', 0, 0, '{"Santa Cruz"}', NULL, 'Efectivo', 'PAID', 220),
	('6464c6c9-b594-4d28-bfaf-0636f9f723bd', NULL, 150, '2026-03-29 02:15:18.924397+00', '2026-03-29 02:15:18.924397+00', 'COMPLETED', 0, 0, '{"En Tienda"}', NULL, 'QR', 'PAID', 150),
	('2b399fef-6eb9-4894-8204-b3c8dbbe288c', '31000000-0000-0000-0000-000000000001', 150, '2026-03-29 02:27:36.530324+00', '2026-03-29 02:27:36.530324+00', 'COMPLETED', 0, 0, '{"En Tienda"}', NULL, 'Efectivo', 'PAID', 150),
	('943b197a-05ae-40b5-b997-fedc9d0acd4a', NULL, 160, '2026-03-29 02:28:54.763779+00', '2026-03-29 02:28:54.763779+00', 'COMPLETED', 0, 10, '{"En Tienda"}', NULL, 'Efectivo', 'PAID', 160),
	('bebfdf14-fc58-4d3d-abb9-09900662093f', 'af4592a3-6850-4bcd-a3f7-bb720af2edd3', 210, '2026-03-29 02:37:21.624715+00', '2026-03-29 02:37:54.343939+00', 'CANCELLED', 0, 10, '{"En Tienda"}', NULL, 'QR', 'PAID', 210),
	('bb8f724b-9996-4eef-b273-f944247d9f15', NULL, 210, '2026-03-29 02:46:37.137235+00', '2026-03-29 02:46:59.107498+00', 'CANCELLED', 0, 10, '{"En Tienda"}', NULL, 'QR', 'PAID', 210),
	('785f3cb1-992d-4e6c-9de4-f754b8922df6', 'af4592a3-6850-4bcd-a3f7-bb720af2edd3', 210, '2026-03-29 17:09:00.249503+00', '2026-03-29 17:09:00.249503+00', 'COMPLETED', 0, 10, '{"En Tienda"}', NULL, 'QR', 'PAID', 210),
	('02924c08-e80c-4fa9-85a6-a823f44b1ab0', 'af4592a3-6850-4bcd-a3f7-bb720af2edd3', 200, '2026-03-29 18:06:57.412584+00', '2026-03-29 18:06:57.412584+00', 'COMPLETED', 50, 0, '{"En Tienda"}', NULL, 'Efectivo', 'PAID', 200),
	('a80509d2-1f82-4c58-b201-a5a48770e667', '31000000-0000-0000-0000-000000000001', 160, '2026-03-29 19:01:04.272242+00', '2026-03-29 19:01:04.272242+00', 'COMPLETED', 0, 10, '{"En Tienda"}', NULL, 'QR', 'PAID', 160),
	('1c528ce4-19b3-412a-a167-ea991921e463', 'af4592a3-6850-4bcd-a3f7-bb720af2edd3', 200, '2026-03-29 02:47:57.607972+00', '2026-03-29 21:04:21.859574+00', 'COMPLETED', 0, 0, '{"En Tienda"}', NULL, 'QR', 'PARTIAL', 100),
	('88003a18-6096-4d4c-974c-f62ea9b2108b', 'af4592a3-6850-4bcd-a3f7-bb720af2edd3', 310, '2026-03-30 13:38:19.871432+00', '2026-04-01 14:35:17.333065+00', 'CANCELLED', 0, 10, '{"Santa Cruz",Delivery}', NULL, 'QR', 'PAID', 310);


--
-- Data for Name: payments; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."payments" ("id", "sale_id", "amount", "method", "date", "note", "created_at") VALUES
	('fe74ac98-0e6a-4f12-ba3f-24ffe4c39549', '9a375817-38f2-483e-947a-57bc1dcf31f1', 280, 'QR', '2026-03-23 23:06:04.130291+00', NULL, '2026-03-23 23:06:04.130291+00'),
	('6c64db49-5f6b-4e8f-be0f-c203a37aabfa', 'e5ecdb16-a2c2-4f11-8df2-96833095fd21', 300, 'QR', '2026-03-23 23:07:04.067125+00', NULL, '2026-03-23 23:07:04.067125+00'),
	('723dee80-504b-4721-b152-c1e87d97f98f', '8b393753-8e03-4489-a393-109ae0d1203b', 100, 'QR', '2026-03-23 23:24:20.03915+00', NULL, '2026-03-23 23:24:20.03915+00'),
	('4c928fd6-1a4a-4132-accb-962254830e81', 'bb68ee59-49e6-4e28-94c7-ca50f7ac0524', 220, 'Efectivo', '2026-03-29 02:14:00.431405+00', NULL, '2026-03-29 02:14:00.431405+00'),
	('00c064cd-15ec-4c23-b3d3-18beed11e7da', '6464c6c9-b594-4d28-bfaf-0636f9f723bd', 150, 'QR', '2026-03-29 02:15:18.948855+00', NULL, '2026-03-29 02:15:18.948855+00'),
	('6f9fdb56-b6d1-4fb4-9b67-ea3287777229', '2b399fef-6eb9-4894-8204-b3c8dbbe288c', 150, 'Efectivo', '2026-03-29 02:27:36.589636+00', NULL, '2026-03-29 02:27:36.589636+00'),
	('ff055a78-4838-4b17-ab96-5aafaeec963f', '943b197a-05ae-40b5-b997-fedc9d0acd4a', 100, 'QR', '2026-03-29 02:28:54.79982+00', NULL, '2026-03-29 02:28:54.79982+00'),
	('512b31c0-1ad8-4084-94e7-b69bada4270a', '943b197a-05ae-40b5-b997-fedc9d0acd4a', 60, 'Efectivo', '2026-03-29 02:28:54.79982+00', NULL, '2026-03-29 02:28:54.79982+00'),
	('cdf3b33c-6109-4f54-b8f9-86b991fbeb2a', 'bebfdf14-fc58-4d3d-abb9-09900662093f', 60, 'Efectivo', '2026-03-29 02:37:21.671509+00', NULL, '2026-03-29 02:37:21.671509+00'),
	('935e997c-a794-40ce-b1da-85db04fc136d', 'bebfdf14-fc58-4d3d-abb9-09900662093f', 150, 'QR', '2026-03-29 02:37:21.671509+00', NULL, '2026-03-29 02:37:21.671509+00'),
	('e7d1debc-8e1a-436b-b172-d6edeba38432', 'bb8f724b-9996-4eef-b273-f944247d9f15', 110, 'Efectivo', '2026-03-29 02:46:37.182179+00', NULL, '2026-03-29 02:46:37.182179+00'),
	('c270c5c9-80c7-47de-806f-7c5b396b822a', 'bb8f724b-9996-4eef-b273-f944247d9f15', 100, 'QR', '2026-03-29 02:46:37.182179+00', NULL, '2026-03-29 02:46:37.182179+00'),
	('938e8136-991a-4b31-850e-985c5c5c8851', '1c528ce4-19b3-412a-a167-ea991921e463', 50, 'QR', '2026-03-29 02:47:57.683528+00', NULL, '2026-03-29 02:47:57.683528+00'),
	('049abe30-9737-45cd-9ac1-885df8a049a7', '1c528ce4-19b3-412a-a167-ea991921e463', 10, 'Efectivo', '2026-03-29 02:48:23.658246+00', NULL, '2026-03-29 02:48:23.658246+00'),
	('7ea177ef-860b-40fe-9318-363f40563c99', '785f3cb1-992d-4e6c-9de4-f754b8922df6', 210, 'QR', '2026-03-29 17:09:00.299753+00', NULL, '2026-03-29 17:09:00.299753+00'),
	('4bbb87c7-6e07-42f4-861d-219104c4f296', '02924c08-e80c-4fa9-85a6-a823f44b1ab0', 200, 'Efectivo', '2026-03-29 18:06:57.526015+00', NULL, '2026-03-29 18:06:57.526015+00'),
	('8db22a31-14b7-47e2-ba35-f0ee6e7b95f5', 'a80509d2-1f82-4c58-b201-a5a48770e667', 160, 'QR', '2026-03-29 19:01:04.313465+00', NULL, '2026-03-29 19:01:04.313465+00'),
	('3724d428-2b3a-4ff5-9aad-0afc636b58b8', '1c528ce4-19b3-412a-a167-ea991921e463', 40, 'Efectivo', '2026-03-29 21:04:21.731428+00', 'pago en efectivo', '2026-03-29 21:04:21.731428+00'),
	('096b7ff3-84cc-4423-8b28-61e9ab0b4a4b', '88003a18-6096-4d4c-974c-f62ea9b2108b', 310, 'QR', '2026-03-30 13:38:19.939734+00', NULL, '2026-03-30 13:38:19.939734+00');


--
-- Data for Name: product_images; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."product_images" ("id", "product_id", "url", "position", "created_at", "color", "color_id") VALUES
	('3b24472f-4c58-411d-84e7-36c6f42ceb9d', 'b0a43159-e2fc-42d0-98bf-efc333c2c85d', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/7gr91q6kjhx-1774573668396.webp', 0, '2026-03-27 12:54:50.347825+00', 'BEIGE', 'b1000000-0000-0000-0000-000000000012'),
	('096fa22d-5282-47fe-94b4-716097164b18', 'b0a43159-e2fc-42d0-98bf-efc333c2c85d', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/vx66aksl2gk-1774573668522.webp', 1, '2026-03-27 12:54:50.347825+00', 'BEIGE', 'b1000000-0000-0000-0000-000000000012'),
	('0f49a8b8-bfc5-45eb-9bf2-da4ea0a215b1', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/o06pyinz68a-1774573688113.webp', 0, '2026-03-27 12:56:18.079638+00', 'BEIGE', 'b1000000-0000-0000-0000-000000000012'),
	('133776d6-e943-4993-96f3-cfb0e843c229', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/1rrnarbl9as-1774573688286.webp', 1, '2026-03-27 12:56:18.079638+00', 'BEIGE', 'b1000000-0000-0000-0000-000000000012'),
	('1d5e3c78-be22-44c1-8e49-febd59398087', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/6f6l835tf6b-1774616127880.webp', 2, '2026-03-27 12:56:18.079638+00', 'AZUL', 'b1000000-0000-0000-0000-000000000004'),
	('130dd1b4-6097-43ca-9ef1-470e7efe1c37', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/5op2zhjnfkq-1774616128033.webp', 3, '2026-03-27 12:56:18.079638+00', 'AZUL', 'b1000000-0000-0000-0000-000000000004'),
	('40a5152f-3bd6-4353-a85e-feaac4ba3b1c', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/hipd0a5zoct-1774616145476.webp', 4, '2026-03-27 12:56:18.079638+00', 'CAFE', 'b1000000-0000-0000-0000-000000000011'),
	('bebb29f5-340e-43c4-9cc3-310c0f0b3dc9', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/gbux1dpzohc-1774616145640.webp', 5, '2026-03-27 12:56:18.079638+00', 'CAFE', 'b1000000-0000-0000-0000-000000000011'),
	('30de14e8-ec14-4f2f-931c-7854933c4de2', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/iglhlmt9jvg-1774616166659.webp', 6, '2026-03-27 12:56:18.079638+00', 'NEGRO', 'b1000000-0000-0000-0000-000000000001'),
	('4bdf846b-f2d5-4dce-9df3-62a49f61858c', '70cc94f7-4cc7-425b-bdf0-0e83a5d8c4a5', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/srziy6rci1-1774616166797.webp', 7, '2026-03-27 12:56:18.079638+00', 'NEGRO', 'b1000000-0000-0000-0000-000000000001'),
	('7ccfa5f5-51e8-45c0-a672-a7be875ed201', '86b5087b-2a66-4896-b3ca-c4a1b61e16fa', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/33tx08xfnbs-1774573712019.webp', 0, '2026-03-27 12:57:07.713331+00', 'NEGRO', 'b1000000-0000-0000-0000-000000000001'),
	('71b95ce4-3ae6-4a0a-94a3-b05ec86e5cdd', '86b5087b-2a66-4896-b3ca-c4a1b61e16fa', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/cor9186apb6-1774573712164.webp', 1, '2026-03-27 12:57:07.713331+00', 'NEGRO', 'b1000000-0000-0000-0000-000000000001'),
	('f2683cd2-76ad-42c3-b9c3-700b996ce407', '86b5087b-2a66-4896-b3ca-c4a1b61e16fa', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/fijy3z49aye-1774616216231.webp', 2, '2026-03-27 12:57:07.713331+00', 'BEIGE', 'b1000000-0000-0000-0000-000000000012'),
	('e22fbdda-d797-49d0-a092-afb8585f9818', '86b5087b-2a66-4896-b3ca-c4a1b61e16fa', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/ev7txvmhtxb-1774616216558.webp', 3, '2026-03-27 12:57:07.713331+00', 'BEIGE', 'b1000000-0000-0000-0000-000000000012'),
	('019b8a69-e550-4831-9d19-bd9e94d02707', '87b2d5f0-c264-4224-97b8-8fbe760393b6', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/mlfnyvq1xt-1774573564480.webp', 0, '2026-03-27 12:59:49.268656+00', 'FUCSIA', 'b1000000-0000-0000-0000-000000000015'),
	('7b5ea20f-a6df-4c0a-99fe-ce8f2bbc3d22', '87b2d5f0-c264-4224-97b8-8fbe760393b6', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/m4x7gprglal-1774573564738.webp', 1, '2026-03-27 12:59:49.268656+00', 'FUCSIA', 'b1000000-0000-0000-0000-000000000015'),
	('7a9bf370-0d65-4236-8b4d-2835516a0457', '0e4a1158-d9dc-46fa-91b9-d444ccf6bd2f', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/8ulivuwkrph-1774573586129.webp', 0, '2026-03-27 13:00:07.829324+00', 'BEIGE', 'b1000000-0000-0000-0000-000000000012'),
	('4221d223-4563-4a41-94c3-7dff908a5a02', '0e4a1158-d9dc-46fa-91b9-d444ccf6bd2f', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/q324es9ead-1774573586318.webp', 1, '2026-03-27 13:00:07.829324+00', 'BEIGE', 'b1000000-0000-0000-0000-000000000012'),
	('f00cd584-026d-452e-9bd6-2e56d9aa0a78', '8d811831-8143-424f-96ed-891f795b66fa', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/mo4bjqf822g-1774573606940.webp', 0, '2026-03-27 13:00:27.319818+00', 'CELESTE', 'b1000000-0000-0000-0000-000000000014'),
	('7d36888e-8573-4170-b9c2-8fb1b5b7c812', '8d811831-8143-424f-96ed-891f795b66fa', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/3ii9e5n0s4n-1774573607070.webp', 1, '2026-03-27 13:00:27.319818+00', 'CELESTE', 'b1000000-0000-0000-0000-000000000014'),
	('ff80618b-93dc-44dc-9b08-8bb37dde5b26', '3f8603fb-973e-49b3-ab92-4b9cddea0557', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/g6x1ivqzkgg-1774573626736.webp', 0, '2026-03-27 13:00:43.662879+00', 'NARANJA', 'b1000000-0000-0000-0000-000000000009'),
	('36792037-ef27-44e1-9712-ed56134b1f51', '3f8603fb-973e-49b3-ab92-4b9cddea0557', 'http://127.0.0.1:54321/storage/v1/object/public/product_images/products/zb2fbaetdo-1774573626864.webp', 1, '2026-03-27 13:00:43.662879+00', 'NARANJA', 'b1000000-0000-0000-0000-000000000009');


--
-- Data for Name: purchase_orders; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."purchase_orders" ("id", "collection_id", "supplier", "order_date", "received_date", "shipping_eur", "exchange_rate", "status", "notes", "created_at", "updated_at") VALUES
	('fd8b9eae-8e13-439e-8902-c76e35d64a7a', '5a28d2bd-b4cb-4995-8871-8a56f7e4c602', 'SHEIN', '2026-03-23', '2026-03-23', 180, 12, 'RECEIVED', 'cortos', '2026-03-23 15:03:23.193003+00', '2026-03-23 15:03:27.736345+00'),
	('5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '5a28d2bd-b4cb-4995-8871-8a56f7e4c602', 'SHEIN', '2026-03-23', NULL, 100, 12, 'CANCELLED', 'vestidos largos', '2026-03-23 16:23:17.950927+00', '2026-03-23 16:43:38.463653+00'),
	('f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '5a28d2bd-b4cb-4995-8871-8a56f7e4c602', 'SHEIN', '2026-03-23', '2026-03-23', 200, 12, 'RECEIVED', 'Vestidos largos', '2026-03-23 16:43:27.431328+00', '2026-03-23 16:43:49.152233+00'),
	('6f319347-1b54-47b9-97bc-9debeac3ad0a', '336cc8ed-5a4e-450e-9bbb-176fc5757b3f', 'SHEIN', '2026-03-24', NULL, 10, 16, 'PENDING', 'Conjuntos largos', '2026-03-24 23:16:49.753453+00', '2026-03-24 23:16:49.753453+00'),
	('946d140d-5e95-4c8e-94da-89069683a5a2', '336cc8ed-5a4e-450e-9bbb-176fc5757b3f', 'SHEIN', '2026-03-24', NULL, 10, 16, 'PENDING', 'Vestidos Cortos', '2026-03-24 23:41:44.773887+00', '2026-03-24 23:41:44.773887+00'),
	('496c3e6e-7737-402b-a428-7669ff359664', '336cc8ed-5a4e-450e-9bbb-176fc5757b3f', 'SHEIN', '2026-03-24', '2026-03-27', 10, 16, 'RECEIVED', 'Vestidos Largos', '2026-03-25 01:26:24.491839+00', '2026-03-27 12:59:17.367203+00'),
	('e8a94bc6-4a21-4524-99c3-20fc0c119545', '336cc8ed-5a4e-450e-9bbb-176fc5757b3f', 'as', '2026-03-25', '2026-03-29', 10, 16, 'RECEIVED', 'Importado desde CSV', '2026-03-25 21:02:52.086235+00', '2026-03-29 21:02:42.399274+00'),
	('3043aca4-4a0a-4a50-887b-2b1b6238e8af', '336cc8ed-5a4e-450e-9bbb-176fc5757b3f', 'SHEIN', '2026-03-24', '2026-03-29', 200, 12, 'RECEIVED', 'Conjuntos Cortos', '2026-03-24 23:10:44.261924+00', '2026-03-29 23:12:41.010521+00'),
	('53eec270-c523-4c90-9a9f-53bb13e2782b', '336cc8ed-5a4e-450e-9bbb-176fc5757b3f', 'SHEIN', '2026-03-29', NULL, 200, 12, 'CANCELLED', NULL, '2026-03-29 23:16:12.149738+00', '2026-03-29 23:17:28.604079+00'),
	('043e7298-11a1-402f-963b-b5ed47365672', '336cc8ed-5a4e-450e-9bbb-176fc5757b3f', 'SHEIN', '2026-03-29', NULL, 200, 12, 'CANCELLED', NULL, '2026-03-29 23:31:48.040945+00', '2026-03-29 23:32:29.191348+00'),
	('c90f44d2-0b16-407e-9282-4d783a06a452', '336cc8ed-5a4e-450e-9bbb-176fc5757b3f', 'SHEIN', '2026-03-29', NULL, 100, 12, 'PENDING', NULL, '2026-03-29 23:33:45.295373+00', '2026-03-30 13:24:52.547587+00'),
	('333d3e81-1e71-4e5e-aafc-62b98aef2a88', '336cc8ed-5a4e-450e-9bbb-176fc5757b3f', 'Shein', '2026-03-30', '2026-03-30', 40, 10.5, 'RECEIVED', NULL, '2026-03-30 13:46:24.570612+00', '2026-03-30 13:48:33.714342+00'),
	('d3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '336cc8ed-5a4e-450e-9bbb-176fc5757b3f', 'SHEIN', '2026-04-01', NULL, 200, 16, 'PENDING', 'Lenceria 2025', '2026-04-01 02:18:53.151603+00', '2026-04-01 02:18:53.151603+00');


--
-- Data for Name: purchase_order_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."purchase_order_items" ("id", "purchase_order_id", "variant_id", "quantity_ordered", "quantity_received", "cost_eur", "cost_price_bs", "created_at") VALUES
	('5e019481-73f9-49df-a524-09a8213c8da2', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '546a9979-7c9e-497c-91ea-2c78020b651f', 1, 0, 12.78, 0, '2026-03-23 16:23:17.967561+00'),
	('0ebd660d-d1e5-4cee-a180-200ca6b06806', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '031970c5-e403-44d5-992b-6a7023d5e6a5', 1, 0, 12.78, 0, '2026-03-23 16:23:17.967561+00'),
	('d26e0c6c-6608-4db3-b049-ee4a7d956294', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '4749f08f-bd7e-4646-abfc-33051502edac', 1, 0, 10.48, 0, '2026-03-23 16:23:17.967561+00'),
	('18755b89-6b59-44a3-84ad-c43151475c41', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', 'af788a55-e9d4-444e-8770-ec810b5113a2', 1, 0, 10.81, 0, '2026-03-23 16:23:17.967561+00'),
	('1fdd82c0-152e-4643-8b1c-f784be062e57', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', 'c3f84d8a-58ca-4c0d-8fea-bda14a4be978', 1, 0, 10.48, 0, '2026-03-23 16:23:17.967561+00'),
	('4c50fb9a-367a-4c3c-a516-29802351d4ea', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '25095467-d840-478e-9e00-174cf2fe1732', 1, 0, 10.81, 0, '2026-03-23 16:23:17.967561+00'),
	('59b700c4-f354-401a-90ff-40e935188ebb', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '998ac502-3c4c-4161-8822-8871db15a9de', 1, 0, 9.97, 0, '2026-03-23 16:23:17.967561+00'),
	('edb19c8a-90ed-4783-8ad8-b99d444d4ace', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '625e36fb-5308-4500-b683-c77c6831c9fe', 1, 0, 11.96, 0, '2026-03-23 16:23:17.967561+00'),
	('5d8d6597-3075-41c1-b627-7c6dea0d9ae2', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', 'c9b659fd-55db-447e-8019-891ee3831f7f', 1, 0, 11.96, 0, '2026-03-23 16:23:17.967561+00'),
	('a75c245a-bed4-44c5-ae31-5df4bbc47306', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '9e05a454-19de-4042-a40d-c2b9ae2fe4c5', 1, 0, 9.97, 0, '2026-03-23 16:23:17.967561+00'),
	('96f48bdb-bbaa-41b5-85ee-c92974147ea4', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '7eb0cafb-867d-4cfc-8e3c-bc0bb7177327', 1, 0, 5.23, 0, '2026-03-23 16:23:17.967561+00'),
	('3cc6d1dd-2bc7-4c5b-adf0-d246a4de900c', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '6893ba89-dbe4-49d4-be8a-a056cc1e5b33', 1, 0, 5.23, 0, '2026-03-23 16:23:17.967561+00'),
	('544d1af2-99ab-4d16-bae0-abc81819607d', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '13759e9d-805e-411e-b4b4-511ee4f4ed7f', 1, 0, 12.25, 0, '2026-03-23 16:23:17.967561+00'),
	('af9a3951-340c-449d-8a06-0f7a11298aed', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '106571c1-a28e-492f-9698-d5f8123b5459', 1, 0, 9.98, 0, '2026-03-23 16:23:17.967561+00'),
	('c60675ef-736f-4a98-a72b-5ab96df123ea', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '04d1111e-2d3c-4d4f-89b4-152de5328f82', 1, 0, 11.64, 0, '2026-03-23 16:23:17.967561+00'),
	('8bb52a6a-6ab1-44f7-9549-82e9cc702648', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', 'fdbdcc31-ef05-4d61-813b-5a269c23d8a3', 1, 0, 12.25, 0, '2026-03-23 16:23:17.967561+00'),
	('d4730217-ba4e-4fbd-93a8-0f5f2416ab67', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '4d8a5458-5341-4837-b120-80dff272e64a', 1, 0, 12.25, 0, '2026-03-23 16:23:17.967561+00'),
	('f0fc36dd-9ab2-49bf-ad0c-97f86c585681', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', 'def982fe-1618-4dc2-9058-5b490610aed4', 1, 0, 9.5, 0, '2026-03-23 16:23:17.967561+00'),
	('0a3b94ad-e042-48b5-916c-0fc507155112', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', 'a28d95e1-814d-4975-bfbf-ce714cc5ad58', 1, 0, 9.85, 0, '2026-03-23 16:23:17.967561+00'),
	('2aa2f3b7-50e5-43ba-bd1a-addf3c0ebc09', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '3c36a1d1-d4ec-421a-b2fd-59772f1ea751', 1, 0, 10.25, 0, '2026-03-23 16:23:17.967561+00'),
	('143264da-a909-460f-8e8d-c4b238125955', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '431153a0-5248-4a4c-8b5b-24f39d92fb73', 1, 0, 10.25, 0, '2026-03-23 16:23:17.967561+00'),
	('62993d22-48fb-422b-8fec-a1b00c99226d', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '9b8fd532-bd92-442a-bf9f-1b2587e31e67', 1, 0, 9.68, 0, '2026-03-23 16:23:17.967561+00'),
	('a1d9da41-5b75-49c9-8c12-1868ff351cd8', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', 'cbe9d992-b612-482b-ac56-0bd8abf530e3', 1, 0, 9.68, 0, '2026-03-23 16:23:17.967561+00'),
	('58e057b5-aeaa-49a5-958e-d57db18fe5a3', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '1fba9930-4c71-4828-8eaa-f9f770a93ca7', 1, 0, 9.97, 0, '2026-03-23 16:23:17.967561+00'),
	('f78ee5b3-dc3c-41c5-be2e-bf44d866a719', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '53f4fcd1-e43a-492f-9656-4a1a8ce6ea30', 1, 0, 10.25, 0, '2026-03-23 16:23:17.967561+00'),
	('c5e6f8fd-4346-4539-90c5-418d3783099b', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '5ba905be-d5bb-439a-9104-a8343e3d5e60', 1, 0, 10.25, 0, '2026-03-23 16:23:17.967561+00'),
	('a2e98863-23c9-4652-902b-d23f453db8ec', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', 'b6197906-8be8-47de-8cfd-86703ca491d6', 1, 0, 10.25, 0, '2026-03-23 16:23:17.967561+00'),
	('b59c7977-d960-4e68-801e-d1f992ee8cdb', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '410b52c3-471f-4873-84a5-f2e45a59e6b5', 1, 0, 10.25, 0, '2026-03-23 16:23:17.967561+00'),
	('1a7c11aa-c6f8-400f-b3be-32390916cc39', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', 'c05c2276-e1a3-4342-a25e-a71626ed0c94', 1, 0, 11.64, 0, '2026-03-23 16:23:17.967561+00'),
	('28f40239-9a2f-4256-a7a8-3c51f973ddc1', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '4b6634a5-4214-45cd-b721-99b11c9f254f', 1, 0, 10.25, 0, '2026-03-23 16:23:17.967561+00'),
	('ddefbb2b-517a-4798-865a-d82536a91bd1', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '74c29096-58de-402c-9e6b-4d6fd9a14a4b', 1, 0, 10.24, 0, '2026-03-23 16:23:17.967561+00'),
	('bfbad8a2-f9be-42e4-8349-472b25d4767a', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '702ea11e-35ae-458a-a12a-5a75c4c9e5c4', 1, 0, 13.67, 0, '2026-03-23 16:23:17.967561+00'),
	('5c9b02f2-22ba-4023-aa2f-476c80287695', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '719ba8a3-01d6-4480-8756-38914c4d94fc', 1, 0, 13.67, 0, '2026-03-23 16:23:17.967561+00'),
	('fca96d9a-354a-4fca-aa21-359ea2da9fd2', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', 'fb766a4c-d79f-45bc-9198-356cf0feb046', 1, 0, 13.67, 0, '2026-03-23 16:23:17.967561+00'),
	('6711e6fd-39d4-40a8-b501-57b3ad9dcdf8', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '6004ad28-6996-4d5b-80a9-690ec361a706', 1, 0, 14.09, 0, '2026-03-23 16:23:17.967561+00'),
	('01b729c7-c65a-4e23-abdc-9db56bce11e1', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', 'f24b0389-f71a-4dd3-85e6-cab18f5c976f', 1, 0, 14.09, 0, '2026-03-23 16:23:17.967561+00'),
	('c1affaa3-ec95-45be-9171-cb2f0d5bebc8', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '8832805e-2133-4a05-9b7e-88db23c907af', 1, 0, 12.29, 0, '2026-03-23 16:23:17.967561+00'),
	('46203f5a-4698-4d15-ba24-4ca4c3b6aab4', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '2abc9ab5-49af-4cb8-bd41-30b83d759793', 1, 0, 12.29, 0, '2026-03-23 16:23:17.967561+00'),
	('583018e1-51de-443a-938d-85948deabf73', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', 'c9467181-befb-4f4f-95d2-2864a600eeb1', 1, 0, 11.68, 0, '2026-03-23 16:23:17.967561+00'),
	('37da5978-bcd4-4eab-b7da-021e32e7e951', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '34ead985-9f71-43f5-a212-51ad0043a27f', 1, 0, 11.68, 0, '2026-03-23 16:23:17.967561+00'),
	('71c97e8e-37a6-4cc8-88f9-694476499c87', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '32a01e3a-abb2-4dab-ae48-2ddc645ed63d', 1, 0, 10.25, 0, '2026-03-23 16:23:17.967561+00'),
	('6e78a4da-bb14-402c-9461-b64b26352012', '5fa0c079-0fc1-4dd0-80da-616cb83a14cb', '10707ded-4c85-4476-abf1-6d257b026787', 1, 0, 10.25, 0, '2026-03-23 16:23:17.967561+00'),
	('af68db8f-dafd-49c0-9306-63666e599389', '6f319347-1b54-47b9-97bc-9debeac3ad0a', 'd76b0d6a-6f2a-4cba-b987-0c61910a99d7', 1, 0, 8.31, 0, '2026-03-24 23:16:49.761905+00'),
	('5cdcb978-a0b7-412a-adfa-284a98ec6300', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '85b7546c-23d6-4c01-b1bd-b5fb6557e910', 1, 0, 7.25, 0, '2026-03-24 23:16:49.761905+00'),
	('293bff68-8ecf-4d1d-abdf-97f4016e37d2', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '42a21b02-856f-4ff8-bb5d-5e55bba37011', 1, 0, 7.5, 0, '2026-03-24 23:16:49.761905+00'),
	('f104c0fc-2ad7-40fc-9797-8c02b87d1283', '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '8ea9b39e-9f87-4ca7-a378-f1fc7b4dad38', 1, 1, 9.89, 418.68, '2026-03-24 23:10:44.28012+00'),
	('cc8bf3db-19ea-4bd2-bd0c-8ef7afcd9e02', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'ccef7347-a0cb-409e-801f-de26537586ea', 1, 1, 8.99, 144.48, '2026-03-23 15:03:23.211104+00'),
	('058dac12-c706-4790-aa60-7b13b614bc4f', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '6b810cb5-7318-4015-a5bd-1286c398c91b', 1, 1, 11.38, 173.16, '2026-03-23 15:03:23.211104+00'),
	('dd8473f8-6dc7-4689-ae9a-d8036ec6f0ce', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'e9aa004d-189b-48e2-8fda-4c6e59fa1c0b', 2, 2, 11.38, 173.16, '2026-03-23 15:03:23.211104+00'),
	('4f71a629-867e-4eaf-b351-55dd9e5ecbb9', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '185ac2d3-e2d0-4b3a-a911-8f7ec76e7afd', 1, 1, 11.95, 180.00, '2026-03-23 15:03:23.211104+00'),
	('3552b603-6b70-408f-a07f-b96328d3ece6', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '60310dba-d89a-45ff-8548-439e5e4e352f', 1, 1, 11.95, 180.00, '2026-03-23 15:03:23.211104+00'),
	('b9b0458d-f612-4ebf-9125-483af5da71cf', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '7eb81e6f-b178-4eab-91da-3b238c3d78a2', 1, 1, 10.47, 162.24, '2026-03-23 15:03:23.211104+00'),
	('bff1c2c6-9917-47f6-94c0-1173490ad568', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'e5b4918e-05d8-4b5d-8b9f-2f4f7d91ade6', 1, 1, 10.47, 162.24, '2026-03-23 15:03:23.211104+00'),
	('523bc23a-bfc4-4e6e-a4b0-1cf852b73658', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '1959c594-90c0-4820-ab70-42d42ddec8cf', 1, 1, 10.47, 162.24, '2026-03-23 15:03:23.211104+00'),
	('5fcab914-139a-4ec1-8a4e-b07ed9776b1a', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '651212d2-2686-49e0-8d97-ab94010e7ac2', 1, 1, 9.58, 151.56, '2026-03-23 15:03:23.211104+00'),
	('4265a04b-e4b6-41be-bc93-e1ade757b21d', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '07ab3375-b54e-486a-90d5-42cc0a4d6df6', 1, 1, 9.58, 151.56, '2026-03-23 15:03:23.211104+00'),
	('9fe810c0-9145-46c9-b99b-69a89cd7f905', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '91746f67-0c4b-4e22-a2e1-4230671ce228', 1, 1, 9.58, 151.56, '2026-03-23 15:03:23.211104+00'),
	('f0ba46e5-e56a-4d8a-ba86-5910997b067e', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'ed839953-0f0b-4311-ba13-9d0d73e7f668', 1, 1, 6.25, 111.60, '2026-03-23 15:03:23.211104+00'),
	('4756cf31-971a-41d0-896b-0950a4c2a765', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '19872cdc-821e-44fb-8abd-e20148d201cb', 1, 1, 6.25, 111.60, '2026-03-23 15:03:23.211104+00'),
	('0ceba373-35d6-4f7d-8c82-b480c0f6ed25', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '861af664-c7fc-4f35-bbe9-43d4bd5ebb69', 1, 1, 7.5, 126.60, '2026-03-23 15:03:23.211104+00'),
	('d317fe51-6965-40a3-90da-90ca96921e60', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'aabb3b7e-f7de-48a3-997f-50a62c84b43a', 1, 1, 7.85, 130.80, '2026-03-23 15:03:23.211104+00'),
	('33d3dda1-a882-4911-b147-a105b0917382', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '75b5b2a3-1dd5-4b17-989e-7e8edfd2d40a', 1, 1, 7.85, 130.80, '2026-03-23 15:03:23.211104+00'),
	('bc514d1b-8126-4513-a4c3-95ff2c1c891f', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'eb39f9bd-254f-4f7d-87d3-3b6d611542ee', 1, 1, 6.26, 111.72, '2026-03-23 15:03:23.211104+00'),
	('b2b508cd-661e-4414-b1ff-35ea2b3710f4', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'b849ee7b-8d0d-4c99-a287-153dd265763b', 1, 1, 9.97, 156.24, '2026-03-23 15:03:23.211104+00'),
	('3a6d4efd-42e9-4a65-a866-97c1bd43197f', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '11dafbad-2647-46d1-a5cc-513fb096629f', 1, 1, 9.97, 156.24, '2026-03-23 15:03:23.211104+00'),
	('0a61545a-a2de-4177-8ce5-3d27de9df8dd', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'e49c8e23-8a3a-42a2-924c-0c81b12ad944', 1, 1, 9.89, 155.28, '2026-03-23 15:03:23.211104+00'),
	('a0ccb0a1-0bee-4970-9887-f3dec0bc871d', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'fdda11af-8a47-4b7d-873d-d1f1d7b4ce5f', 1, 1, 10.05, 157.20, '2026-03-23 15:03:23.211104+00'),
	('e263b2d3-5c82-4d43-bf01-4916903e0d02', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', 'd3f3facc-77f0-46e3-8e9a-83be54ee7310', 1, 1, 7.69, 263.76, '2026-03-23 16:43:27.450386+00'),
	('b732f06b-223f-4dd2-9f34-e92095977dcd', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '7c9adfd3-4a0d-4ac3-8acd-d2dca09e07a3', 1, 1, 7.69, 263.76, '2026-03-23 16:43:27.450386+00'),
	('d12d22da-e46b-4c93-b858-9ee30b52ebdf', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '6f205bcd-8c32-4d7a-af98-731270171883', 1, 1, 7.69, 263.76, '2026-03-23 16:43:27.450386+00'),
	('1bb57908-a2a2-41ae-a0b7-2e140af1a3d9', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '9ec2620d-33fb-4d8b-b2ed-d4de018b89cf', 1, 1, 7.69, 263.76, '2026-03-23 16:43:27.450386+00'),
	('a5881e42-d5e5-4c8c-8c00-fd5044d01257', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', 'e4d75502-70c8-49e0-aa0a-67d553ffec67', 2, 2, 5.81, 241.20, '2026-03-23 16:43:27.450386+00'),
	('fa2af960-ee0f-4de6-b771-ea7bcf9b422c', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '50be62b9-be59-454d-ac33-9113d6dbc431', 1, 1, 5.57, 238.32, '2026-03-23 16:43:27.450386+00'),
	('9356e89e-8dee-4203-a1b6-bf2d198a79fc', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '8959bb25-0608-4f72-8288-4e1722ea45c1', 1, 1, 5.57, 238.32, '2026-03-23 16:43:27.450386+00'),
	('d8d57fed-0c69-4d89-ae86-463278933df2', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '82a567d1-b597-4a14-9512-d4d339d1a097', 1, 1, 10.05, 157.20, '2026-03-23 15:03:23.211104+00'),
	('ccef6f09-fee7-43e5-b429-0d1c9b433aee', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '038bb8f6-2b56-473b-bf96-de734a057b77', 1, 1, 9.11, 145.92, '2026-03-23 15:03:23.211104+00'),
	('aa5fc89b-0905-4c16-9b8f-9f389ca84a46', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '5907c6dd-85d7-48f9-bf32-104026979c4d', 1, 1, 9.11, 145.92, '2026-03-23 15:03:23.211104+00'),
	('c71ad19c-0815-4776-9659-eef763ad39e9', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '3ded1a86-0738-49bb-b6a5-cd45e3b96546', 1, 1, 6.51, 114.72, '2026-03-23 15:03:23.211104+00'),
	('a2387c45-9c56-4f72-b8a2-87656edfbe1b', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '88c349ee-9228-4a47-b1db-4977527dcb76', 1, 1, 6.33, 112.56, '2026-03-23 15:03:23.211104+00'),
	('7b54ba4f-0725-4da4-a85f-21e47d98d239', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '26ee8fb9-3e28-47be-a3c7-dfad5582d6e0', 1, 1, 6.33, 112.56, '2026-03-23 15:03:23.211104+00'),
	('971c6d04-64b1-4c4b-b044-6f6bf536ffb7', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '604331e2-9a79-4ca5-9557-fe76b7fbf513', 1, 1, 7.61, 127.92, '2026-03-23 15:03:23.211104+00'),
	('7c65de05-252b-4481-9858-0da293aa2cb9', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '4885074e-17a6-4a19-af89-4ee652a4b442', 1, 1, 7.42, 125.64, '2026-03-23 15:03:23.211104+00'),
	('279e5bfa-83e8-4d0a-ac9f-ec9fcf03d9c4', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '91cac661-cc91-4ef7-b969-088e054d088d', 1, 1, 8.12, 134.04, '2026-03-23 15:03:23.211104+00'),
	('e7caa3ed-0944-4010-92e7-74e2d94846df', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '66eafb1e-9459-43c3-8311-c6e721b8311f', 1, 1, 8.12, 134.04, '2026-03-23 15:03:23.211104+00'),
	('91ccc3be-bfdd-4aba-a5c9-4b98318e1b47', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '78e83e7a-b8be-4b36-a31d-4ddba1b617f8', 1, 1, 5.56, 103.32, '2026-03-23 15:03:23.211104+00'),
	('394a89cc-27ab-4e9a-be84-68d2a9704243', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '5394f1de-9a9c-46d5-9262-c23659e86fa0', 2, 2, 6.27, 111.84, '2026-03-23 15:03:23.211104+00'),
	('480d7c2b-04e9-4d52-99c7-7f9d06e832bf', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'e402c29f-b287-479b-bc54-50fcbf8a4d1b', 2, 2, 6.27, 111.84, '2026-03-23 15:03:23.211104+00'),
	('03cf41ac-496a-4783-abea-849312fb681c', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'cc6a73e8-7fe0-4539-800c-8ffbd71d0de9', 1, 1, 11.14, 170.28, '2026-03-23 15:03:23.211104+00'),
	('8fb346ed-6a21-4bab-901f-d840d7caf1cb', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '8cc3ee29-6faa-4a7c-9260-44e0a5cc62d5', 1, 1, 8.69, 140.88, '2026-03-23 15:03:23.211104+00'),
	('56e88e0e-3067-401a-bd7b-00e53a190db2', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '2c46d675-0513-4b00-9f61-7d9a8a414231', 1, 1, 8.69, 140.88, '2026-03-23 15:03:23.211104+00'),
	('09ba3a9d-c048-4f71-9a3e-669735d4e3eb', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '947a854e-113f-47ac-810c-23df0cabc950', 1, 1, 9.68, 152.76, '2026-03-23 15:03:23.211104+00'),
	('c4385e01-6573-4189-b72d-d67110cfab22', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'e269876e-d9ae-451f-87d1-61a49695e1fb', 1, 1, 9.68, 152.76, '2026-03-23 15:03:23.211104+00'),
	('7c100409-8a76-4883-a86a-8e0b42cf31b3', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '957c66a2-a23c-474b-88c8-7060d4ea3502', 2, 2, 6.82, 118.44, '2026-03-23 15:03:23.211104+00'),
	('da21293f-21fc-47c1-ad3f-54fdb497e464', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'eeae2a88-9009-421c-84ef-75dc1583ed26', 2, 2, 6.82, 118.44, '2026-03-23 15:03:23.211104+00'),
	('5b01dfce-c165-42ae-ac59-c3814c7a40ff', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '1c7e38d8-083f-412f-b181-507af0990756', 1, 1, 9.1, 145.80, '2026-03-23 15:03:23.211104+00'),
	('592c0021-6fa8-4945-9ec1-f82e4d7e1d32', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'a495fe62-a092-4161-9826-4b4996f38d50', 1, 1, 9.1, 145.80, '2026-03-23 15:03:23.211104+00'),
	('7090595a-3734-41fd-8b29-0f6ed56554b1', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'b22e91ec-4121-4fbf-838a-f9d21f03943c', 1, 1, 10.24, 159.48, '2026-03-23 15:03:23.211104+00'),
	('889f1393-d478-4f75-b288-077307991b55', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '758aa6c3-ba55-4ef2-ae09-8601896619ec', 1, 1, 7.4, 125.40, '2026-03-23 15:03:23.211104+00'),
	('101bbae2-3c2e-44a1-87dd-fd89997ebb06', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '252d60c2-c0ff-4b06-91f2-7f9ca89dcece', 1, 1, 7.4, 125.40, '2026-03-23 15:03:23.211104+00'),
	('7d43e884-2cc2-4576-b0c0-4811da40073e', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'ab60cca1-181e-4b53-bb80-ab306dced57b', 1, 1, 10.82, 166.44, '2026-03-23 15:03:23.211104+00'),
	('3697fc84-fb99-44e8-a582-52b94ee7b0ac', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'f310a353-37f8-4de6-beef-977714c72c2e', 1, 1, 10.82, 166.44, '2026-03-23 15:03:23.211104+00'),
	('7faa4154-d8d9-4247-90cc-0e0ade155f9d', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '0cb6d55d-3f5a-4ee7-b9c8-d67940e0d0e5', 1, 1, 10.54, 163.08, '2026-03-23 15:03:23.211104+00'),
	('e3603b1e-ad52-487b-81fc-4559d58fe16d', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '8da77b84-96c6-42cb-b063-a84fb549d65d', 1, 1, 10.54, 163.08, '2026-03-23 15:03:23.211104+00'),
	('083205ac-1482-4db2-a567-288f85b80bcc', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '9ee786a5-5dd4-42b6-a5a3-472a0286817c', 1, 1, 10.54, 163.08, '2026-03-23 15:03:23.211104+00'),
	('89bb183a-5eac-49a9-83dc-4166650bf80b', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'feba33f1-cb71-4849-8150-6b46cae9b4b1', 1, 1, 10.54, 163.08, '2026-03-23 15:03:23.211104+00'),
	('0adc8fcc-e6d7-4e7c-9c1f-cdfdd3d63198', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', '3285a888-8c6c-4a1b-a0ee-227d5857b65e', 1, 1, 9.4, 149.40, '2026-03-23 15:03:23.211104+00'),
	('c8f5a5af-6fe2-461a-8b0f-0a926c5e4815', 'fd8b9eae-8e13-439e-8902-c76e35d64a7a', 'be879cec-ae02-422a-a50d-3b58a729c0fc', 1, 1, 9.4, 149.40, '2026-03-23 15:03:23.211104+00'),
	('8545a745-99f6-459b-abf9-1deeca94b7a5', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '65d471bb-cba4-464a-a26a-06b8aba042d1', 1, 1, 5.64, 239.16, '2026-03-23 16:43:27.450386+00'),
	('41ebc8a4-bae7-4de7-97fd-e5fbea3a576a', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '32599bcc-2455-4dce-8260-d917124ff2bf', 1, 1, 8.83, 277.44, '2026-03-23 16:43:27.450386+00'),
	('f8b13b1c-165e-4a84-90fd-3212ac75582c', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '7aca7a50-b155-48d7-9a7e-daf823401942', 1, 1, 8.83, 277.44, '2026-03-23 16:43:27.450386+00'),
	('e4c11ded-ee71-429b-aaa8-87a5ab2422c4', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '1b673074-2a34-4c95-84e4-7e051651fb67', 1, 1, 9.11, 280.80, '2026-03-23 16:43:27.450386+00'),
	('a8a61966-e015-4a12-a177-f565a57b7c72', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', '77bd181b-98f0-4332-9ac0-33bebb929619', 1, 1, 7.25, 258.48, '2026-03-23 16:43:27.450386+00'),
	('7b486f38-5c2d-4eca-9fa3-49979438283b', 'f298fe4f-a0f3-4ea4-80d1-2108dc1f2925', 'c952c747-32c0-496f-80c8-7d631f349821', 1, 1, 7.25, 258.48, '2026-03-23 16:43:27.450386+00'),
	('454d8a9c-a923-4a67-9ace-23d039dd3c3d', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '5fc297b5-9369-41d1-89e1-9382b08f01e3', 1, 0, 8.44, 0, '2026-03-24 23:16:49.761905+00'),
	('3cd14a25-93c0-4144-9b00-92be8197459b', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '589db564-6b7d-4ce8-a642-3f5c44af4068', 1, 0, 5.08, 0, '2026-03-24 23:16:49.761905+00'),
	('bed6cd7b-3a4c-4349-8ed9-2783b0dd40fe', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '865f9ca1-d783-4d9e-960a-c1f321fe09c5', 1, 0, 5.9, 0, '2026-03-24 23:16:49.761905+00'),
	('8ae1192d-c813-45cb-b92f-8fbf08091b48', '6f319347-1b54-47b9-97bc-9debeac3ad0a', 'c5b11e8c-03e0-408d-b9ca-962a57a6a2b1', 1, 0, 5.9, 0, '2026-03-24 23:16:49.761905+00'),
	('2ef0c460-c283-4830-90c7-2d8aae0be2a4', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '4cb20686-25bb-4a8c-aacc-fc73dd73a5c0', 1, 0, 6.27, 0, '2026-03-24 23:16:49.761905+00'),
	('e227e0af-d2fa-4301-a704-91339f380434', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '43eca200-5195-4797-82f2-6e5cdab0f7cd', 1, 0, 7.78, 0, '2026-03-24 23:16:49.761905+00'),
	('56ddc8c2-c8ce-40d4-9ade-f0d10946fc8d', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '7cbb2fde-98d5-4083-8e6a-daa75aaa5822', 1, 0, 7.25, 0, '2026-03-24 23:16:49.761905+00'),
	('77ed3ebc-803c-453d-b024-f7ffad4d2b3e', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '356eb3f8-4a42-487a-858a-9a24e14e944a', 1, 0, 12.35, 0, '2026-03-24 23:16:49.761905+00'),
	('eaf180a0-87bd-4ec5-adff-c3a4eb167177', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '40d723f5-2e10-4916-90eb-167d05485875', 1, 0, 12, 0, '2026-03-24 23:16:49.761905+00'),
	('6e5e96a6-be71-4706-9b42-394f3c7c7b97', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '3a46d5a8-25ca-48ac-a9b5-e3922db5cb0f', 1, 0, 13.29, 0, '2026-03-24 23:16:49.761905+00'),
	('a79c0922-311c-4850-8d85-9f84939cb270', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '425e26c1-9898-4860-b61b-759c20b92df5', 1, 0, 8.29, 0, '2026-03-24 23:16:49.761905+00'),
	('407075e3-ca49-4e4e-ac5a-3763973d970e', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '71a4fd66-5d8f-4513-a963-06966905f697', 1, 0, 11.04, 0, '2026-03-24 23:16:49.761905+00'),
	('3f5977c1-104f-4a0a-a47c-7dad35d4ca1c', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '241a90c4-c2ef-4321-8ad4-ad5a24d90a6c', 1, 0, 11, 0, '2026-03-24 23:16:49.761905+00'),
	('6ee7e23f-52f4-40cb-91d6-3e03cb015431', '6f319347-1b54-47b9-97bc-9debeac3ad0a', 'e63d74e8-2f9b-46a1-81eb-29a4e99496ae', 1, 0, 6.99, 0, '2026-03-24 23:16:49.761905+00'),
	('e2c144f2-2077-44c2-94cb-3ff4a19e9984', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '12f0b0d5-6401-4ccb-9350-991b18713852', 1, 0, 9.32, 0, '2026-03-24 23:16:49.761905+00'),
	('cb228194-0606-4a72-947d-87121ee11614', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '3ea42e89-f6c1-48ab-9f0f-53e6b6df647b', 1, 0, 7.5, 0, '2026-03-24 23:16:49.761905+00'),
	('689b9eb6-51ea-4167-b3b9-75d00b054a4e', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '071258a3-47d5-4bb4-ad1d-d8ad7027a7f2', 1, 0, 7.4, 0, '2026-03-24 23:16:49.761905+00'),
	('4fa459a4-eba2-469b-864f-3714f60ed626', '6f319347-1b54-47b9-97bc-9debeac3ad0a', '73320904-3eb9-475d-b6a0-a295ad268e9f', 1, 0, 7.4, 0, '2026-03-24 23:16:49.761905+00'),
	('18c2b7f0-a7bc-47d7-a616-1de57280af45', '946d140d-5e95-4c8e-94da-89069683a5a2', '2aea8d8b-4f39-484f-9165-7079d790dfaa', 1, 0, 5.87, 0, '2026-03-24 23:41:44.782544+00'),
	('1dda58f3-0d12-455b-9711-34470882b61f', '946d140d-5e95-4c8e-94da-89069683a5a2', '40a73c09-98d3-44f3-9e94-96aea644fdda', 1, 0, 6.53, 0, '2026-03-24 23:41:44.782544+00'),
	('c35ee317-87e6-4d87-add3-8e842432914e', '946d140d-5e95-4c8e-94da-89069683a5a2', '9e739f09-1e36-4240-880f-d7d1940e1101', 1, 0, 3.5, 0, '2026-03-24 23:41:44.782544+00'),
	('012c997d-ce1b-4402-b65e-3d8a807aadeb', '946d140d-5e95-4c8e-94da-89069683a5a2', '3b435784-b08c-4887-a4ff-898d84a07978', 1, 0, 6, 0, '2026-03-24 23:41:44.782544+00'),
	('031c0ff7-3d80-4d2b-a6d7-03e612369320', '946d140d-5e95-4c8e-94da-89069683a5a2', 'a44f76e5-a3f2-421a-9afd-df0e506bd287', 1, 0, 2.93, 0, '2026-03-24 23:41:44.782544+00'),
	('8ec214ec-b3cd-4e95-836d-9ab2a8c43c8f', '946d140d-5e95-4c8e-94da-89069683a5a2', '627314d2-896a-40a7-a23c-7940bd2f8881', 1, 0, 2.93, 0, '2026-03-24 23:41:44.782544+00'),
	('cb925ccc-230a-4ffe-952a-e42fc057be0d', '946d140d-5e95-4c8e-94da-89069683a5a2', '5024248e-6458-4616-938b-0c5439456e5c', 1, 0, 2.93, 0, '2026-03-24 23:41:44.782544+00'),
	('66bd0f3c-e926-4ee2-847e-98fb7bc59864', '946d140d-5e95-4c8e-94da-89069683a5a2', 'deecd9ab-3f00-43de-bc70-299d536b08d3', 1, 0, 3.91, 0, '2026-03-24 23:41:44.782544+00'),
	('fe77ea28-d2bd-4d4e-aa1b-ba8841474a88', '946d140d-5e95-4c8e-94da-89069683a5a2', 'e9d5d224-12b5-429a-98c7-008161d3d775', 1, 0, 3.91, 0, '2026-03-24 23:41:44.782544+00'),
	('8364ee2a-03ce-44bb-aa06-a909b5c1b432', '946d140d-5e95-4c8e-94da-89069683a5a2', 'eedd82ef-0ad2-4db3-ad15-01570099d8d9', 1, 0, 7, 0, '2026-03-24 23:41:44.782544+00'),
	('16152790-ee45-472d-b137-1b4252b920e7', '946d140d-5e95-4c8e-94da-89069683a5a2', '09ca3bb3-21e3-4f91-b503-9b071b1ba4e6', 1, 0, 7.7, 0, '2026-03-24 23:41:44.782544+00'),
	('813da15a-5521-4495-a21b-7e2c0856f1bd', '946d140d-5e95-4c8e-94da-89069683a5a2', 'bc5a07ff-be98-447c-92c3-237aa7cd38af', 1, 0, 4.22, 0, '2026-03-24 23:41:44.782544+00'),
	('7e67ce40-bd41-47db-9ca9-bb84a1191117', '946d140d-5e95-4c8e-94da-89069683a5a2', 'ca6b110e-a3a8-441a-9f90-16724370fde0', 1, 0, 4.22, 0, '2026-03-24 23:41:44.782544+00'),
	('cda99935-ece8-4dcd-abc6-5f0f514ba5b5', '946d140d-5e95-4c8e-94da-89069683a5a2', '91d900a4-d6b2-4173-9e5c-32ed322affff', 1, 0, 4.22, 0, '2026-03-24 23:41:44.782544+00'),
	('5d4b8a17-a7c2-4781-9f2a-dfb65c22e7e6', '946d140d-5e95-4c8e-94da-89069683a5a2', '3ae0f116-41dd-4d38-a4d4-bf964bbe29a6', 1, 0, 5, 0, '2026-03-24 23:41:44.782544+00'),
	('b8a1436f-b83e-4a2b-aee4-23106e5423c9', '946d140d-5e95-4c8e-94da-89069683a5a2', '3e7d1fc5-6bef-4be0-a7bd-7a180a5b3587', 1, 0, 2.5, 0, '2026-03-24 23:41:44.782544+00'),
	('695c1c50-51e2-4604-a1a0-33d457f406a4', '946d140d-5e95-4c8e-94da-89069683a5a2', 'b6abce06-9cca-439a-b592-a8d0d99e3005', 1, 0, 6.81, 0, '2026-03-24 23:41:44.782544+00'),
	('8efe3e2f-2d7f-45a4-8a5e-dfc33ea6c9c3', '946d140d-5e95-4c8e-94da-89069683a5a2', '57ba6276-e1c9-4910-8eeb-06c98c3fc298', 2, 0, 8.5, 0, '2026-03-24 23:41:44.782544+00'),
	('fe460aee-6e0e-4e00-b7fa-e61e275d312d', '946d140d-5e95-4c8e-94da-89069683a5a2', 'cfcfbb92-df7d-4335-9549-fd67660d075b', 1, 0, 7.67, 0, '2026-03-24 23:41:44.782544+00'),
	('413cdc11-5995-4eaa-a861-9185fae13541', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '66cbab15-fcb9-4f02-ad25-524c5703b7a8', 1, 1, 3.62, 63.04, '2026-03-25 21:02:52.116622+00'),
	('7498de85-ce5a-4f5d-a17d-6b649be9c0a2', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'e5ec318e-a4e8-4358-a8dc-0b3af09468c1', 1, 1, 3.62, 63.04, '2026-03-25 21:02:52.116622+00'),
	('8de1b29a-c431-4df9-8932-80952d7dba64', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '81896dde-77ea-431a-a2a6-c69670165873', 1, 1, 4.57, 78.24, '2026-03-25 21:02:52.116622+00'),
	('04869806-e6a8-47ca-aba2-2bf37cefb72e', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '12f75a26-50bb-481e-a768-28b0f0cc8dff', 1, 1, 4.57, 78.24, '2026-03-25 21:02:52.116622+00'),
	('d561eacc-11da-4e8c-ac7f-436947dd3938', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'e9f04402-ddee-4695-aec3-6c6dca2766ea', 1, 1, 4.57, 78.24, '2026-03-25 21:02:52.116622+00'),
	('ba5ec220-e768-45d8-a713-429a2333ef43', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'c7b46a6a-cf16-4b11-bf31-6bb7838eb891', 1, 1, 6.75, 113.12, '2026-03-25 21:02:52.116622+00'),
	('6bd931d6-d910-4bd8-92de-516c88cac036', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '9955f0b1-cc00-4abb-8390-9d0e7f9255e4', 1, 1, 6.75, 113.12, '2026-03-25 21:02:52.116622+00'),
	('b0b1384b-a5b8-4550-87fb-098dcaabefc1', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2d6ffd23-5866-431d-993e-f9165f780b71', 1, 1, 5.17, 87.84, '2026-03-25 21:02:52.116622+00'),
	('24ea5aed-d968-40e7-a75d-7278c404cd7c', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '91b044e7-63e6-43b8-989a-f4064a69cf47', 1, 1, 5.17, 87.84, '2026-03-25 21:02:52.116622+00'),
	('7fd9ea1f-345c-478f-88b6-5484f2501148', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '1d5232d8-d75b-47e3-94b4-15bf00215375', 1, 1, 7.12, 119.04, '2026-03-25 21:02:52.116622+00'),
	('290d7a16-1584-49ba-b579-6297f0ed6cf7', '496c3e6e-7737-402b-a428-7669ff359664', 'f0cb6f6a-e053-46e6-bb67-aea07091eb97', 1, 1, 4.11, 70.56, '2026-03-25 01:26:24.508191+00'),
	('404fb046-c85f-41a3-a079-b56226e6db01', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '2566a6ca-1824-46da-9f60-d4a48a1c9d07', 1, 1, 6.88, 115.20, '2026-03-25 21:02:52.116622+00'),
	('630d9a93-5a46-4423-a495-d146d4202fc5', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '4f757aa1-7393-4845-81ea-a2a3885dd374', 1, 1, 6.53, 109.60, '2026-03-25 21:02:52.116622+00'),
	('51a6c035-3917-4290-a1d6-af536d91a782', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'ecccf587-6c2e-4bfd-87c3-b1596ff3cbd1', 1, 1, 6.53, 109.60, '2026-03-25 21:02:52.116622+00'),
	('a7529031-7777-4b32-9da8-73b869b87776', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'a1d0adf5-029a-411e-beb0-b326415d3927', 1, 1, 3.27, 57.44, '2026-03-25 21:02:52.116622+00'),
	('780cd3ba-48e7-4517-8e15-3c303a755cc6', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'bb7d7dd2-3942-4723-8df8-a9efcbd91ba1', 1, 1, 5.17, 87.84, '2026-03-25 21:02:52.116622+00'),
	('014422bb-4873-42a6-b015-4786447b0e41', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '27571329-6307-46bf-b184-f967f8311547', 1, 1, 4.38, 75.20, '2026-03-25 21:02:52.116622+00'),
	('70f300ce-cddd-4852-a9b6-758512e08f8d', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'a5d40599-65f2-4b2d-9cb1-f14be89e6848', 1, 1, 4.38, 75.20, '2026-03-25 21:02:52.116622+00'),
	('88dde2b5-6292-46f4-b87c-ca67e8d42965', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'a5ee6eeb-ef5f-44d9-a885-5769041a5cab', 1, 1, 4.38, 75.20, '2026-03-25 21:02:52.116622+00'),
	('aaa0a633-47a4-46c9-b1b6-4c7456cc6882', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'ea8ea87d-4720-4a4d-ae4d-aec8e3baf267', 1, 1, 4.9, 83.52, '2026-03-25 21:02:52.116622+00'),
	('7dc18518-3c4d-4738-9b68-b50f79392c06', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'd8d49d0f-1f54-4b48-9199-b4f5d4931025', 1, 1, 4.9, 83.52, '2026-03-25 21:02:52.116622+00'),
	('ea365b84-6d80-4c5a-8409-c40f14955f56', '496c3e6e-7737-402b-a428-7669ff359664', '177afa1a-f048-47ab-941f-53a70b4030ab', 1, 1, 3.77, 65.12, '2026-03-25 01:26:24.508191+00'),
	('834459ff-c533-4504-a423-bec59984a769', '496c3e6e-7737-402b-a428-7669ff359664', 'e0f74ad0-838c-4430-b5a9-594a7b663318', 1, 1, 9.01, 148.96, '2026-03-25 01:26:24.508191+00'),
	('a07667e3-283c-4b42-96cd-fc65b67b9b8b', '496c3e6e-7737-402b-a428-7669ff359664', '040731ff-447c-4fbc-8aeb-4055487f17f4', 1, 1, 9.89, 163.04, '2026-03-25 01:26:24.508191+00'),
	('d1307c6a-c549-49f2-a91f-a786ffbe2a61', '496c3e6e-7737-402b-a428-7669ff359664', '417f9b96-9008-4587-97ba-1845609e7842', 1, 1, 7, 116.80, '2026-03-25 01:26:24.508191+00'),
	('1d56f1a3-1868-4a47-a623-71056b23e393', '496c3e6e-7737-402b-a428-7669ff359664', '4f88cda0-1c74-4a65-b5c8-4ed8c06881f6', 1, 1, 7, 116.80, '2026-03-25 01:26:24.508191+00'),
	('b4d44af4-9bae-4d6e-90f7-ad17e537967a', '496c3e6e-7737-402b-a428-7669ff359664', 'ae875384-e917-4bf2-8390-ca7ce0287032', 1, 1, 8.95, 148.00, '2026-03-25 01:26:24.508191+00'),
	('27de966b-dd65-413d-9a0c-e16aec5e90cd', '496c3e6e-7737-402b-a428-7669ff359664', '5b96f333-18eb-43d5-a448-7781c2f1a53f', 1, 1, 5, 84.80, '2026-03-25 01:26:24.508191+00'),
	('b81c3b8f-be55-4b5b-8987-e8a1edeab0c2', '496c3e6e-7737-402b-a428-7669ff359664', '6bb1348b-d8ab-4c3b-8479-db8978c5cdb6', 1, 1, 8.02, 133.12, '2026-03-25 01:26:24.508191+00'),
	('ad898b97-4e20-46db-93c6-9fdf9aa385dd', '496c3e6e-7737-402b-a428-7669ff359664', 'a0fa1635-c8fc-4713-a869-8502dbc041f9', 1, 1, 6.48, 108.48, '2026-03-25 01:26:24.508191+00'),
	('fd222374-4aa4-4a34-8f19-f48cb7a31b5c', '496c3e6e-7737-402b-a428-7669ff359664', 'f8d25909-538b-4864-b67e-179016e38e08', 1, 1, 6.48, 108.48, '2026-03-25 01:26:24.508191+00'),
	('df1e9a78-5c47-4c9b-b810-c2f314ac12ee', '496c3e6e-7737-402b-a428-7669ff359664', 'a30c26e5-23d3-479d-a63d-1b4e489cd262', 1, 1, 6.61, 110.56, '2026-03-25 01:26:24.508191+00'),
	('aae71931-caa1-48fc-aeb4-2fb099db6a76', '496c3e6e-7737-402b-a428-7669ff359664', '8e03135d-8327-447b-bc14-31718d1e9dfd', 1, 1, 7.18, 119.68, '2026-03-25 01:26:24.508191+00'),
	('674b6966-fbe3-4f19-a4b2-18fac1532c2f', '496c3e6e-7737-402b-a428-7669ff359664', '1ea728ab-f2a7-40ca-b50a-9daf8f4e702b', 1, 1, 6.36, 106.56, '2026-03-25 01:26:24.508191+00'),
	('7b7d1305-c5af-4424-a4d1-6accc905c00a', '496c3e6e-7737-402b-a428-7669ff359664', '9c2ef179-dbc3-469c-ad3e-975f9638c77a', 1, 1, 8.93, 147.68, '2026-03-25 01:26:24.508191+00'),
	('8ca147aa-7ed1-4ead-aecc-fc3cb308495b', '496c3e6e-7737-402b-a428-7669ff359664', '0da344d6-fae0-41b2-a52d-1bda4e84ad98', 1, 1, 8.95, 148.00, '2026-03-25 01:26:24.508191+00'),
	('d32634d9-df51-4f0c-ae31-670a66ed69be', '496c3e6e-7737-402b-a428-7669ff359664', '22f28e23-85fa-4a2f-9eb2-735e524ed7c8', 1, 1, 8.63, 142.88, '2026-03-25 01:26:24.508191+00'),
	('81208775-a33e-41a6-9cb8-99454543fdd3', '496c3e6e-7737-402b-a428-7669ff359664', '5a1e074c-52ce-419e-96db-b07d02cea9c1', 1, 1, 5, 84.80, '2026-03-25 01:26:24.508191+00'),
	('5fc5768a-3029-46b2-867c-444e59ce8e58', '496c3e6e-7737-402b-a428-7669ff359664', '950f4016-24a6-4ce5-8cd6-05cd946d2eea', 1, 1, 4.67, 79.52, '2026-03-25 01:26:24.508191+00'),
	('98d9082f-1339-43d7-a929-38dcb3f5635c', '496c3e6e-7737-402b-a428-7669ff359664', '07946f62-db37-484f-868f-007169a808fa', 1, 1, 4.67, 79.52, '2026-03-25 01:26:24.508191+00'),
	('9090177d-0fb3-45e5-a1a0-1f504b83389d', '496c3e6e-7737-402b-a428-7669ff359664', '8cbee79d-4c5b-4056-b7e0-dc8939763d7e', 1, 1, 7.12, 118.72, '2026-03-25 01:26:24.508191+00'),
	('579ed93b-3cf6-4602-b5c8-9445d450c83a', '496c3e6e-7737-402b-a428-7669ff359664', '4f2a021a-5052-440d-b590-22422c2783d7', 1, 1, 7.12, 118.72, '2026-03-25 01:26:24.508191+00'),
	('fe9dac51-5c1c-442c-8cb9-94e6dd0209fb', '496c3e6e-7737-402b-a428-7669ff359664', 'e9cf68a9-6ec1-4242-b618-7ca8b9c12c1e', 1, 1, 7, 116.80, '2026-03-25 01:26:24.508191+00'),
	('5b99bd44-4e2c-4db1-8d66-3a4d796fa3c5', '496c3e6e-7737-402b-a428-7669ff359664', '01732658-7f88-44b2-b47d-c68e8875dda6', 1, 1, 4.71, 80.16, '2026-03-25 01:26:24.508191+00'),
	('2632aee4-48d8-4575-9a30-8e8282c2bcc6', '496c3e6e-7737-402b-a428-7669ff359664', '497c0c42-703f-4610-ab24-61248951f390', 1, 1, 7.86, 130.56, '2026-03-25 01:26:24.508191+00'),
	('1ad918b3-3083-445c-b0ea-193edaa5398e', '496c3e6e-7737-402b-a428-7669ff359664', '959be026-d010-4494-8fb7-bd0f03c1ef8d', 1, 1, 8.5, 140.80, '2026-03-25 01:26:24.508191+00'),
	('6a301bad-00a5-4214-8a69-be3ef9d47cad', '496c3e6e-7737-402b-a428-7669ff359664', 'bea60aed-f1a7-45bf-bac8-e74e132231e2', 1, 1, 4.75, 80.80, '2026-03-25 01:26:24.508191+00'),
	('8cbc7d89-f25f-4223-ad60-67051eba17a6', '496c3e6e-7737-402b-a428-7669ff359664', 'c20e0f7e-4f84-49ed-a3d9-d8303f6204fa', 1, 1, 10.94, 179.84, '2026-03-25 01:26:24.508191+00'),
	('fef0bf19-9825-42e0-b987-139140b0fb79', '496c3e6e-7737-402b-a428-7669ff359664', '12c568bc-0b0b-4059-9516-fe7e55d0cedf', 1, 1, 9.89, 163.04, '2026-03-25 01:26:24.508191+00'),
	('cf546b83-7c66-4058-a4e5-727a94755472', '496c3e6e-7737-402b-a428-7669ff359664', '9c4b16f5-4709-44a3-83b4-d57e44f53a2c', 1, 1, 8.5, 140.80, '2026-03-25 01:26:24.508191+00'),
	('bf19d7fb-8d14-4f7d-bc8a-51ba20892e27', '496c3e6e-7737-402b-a428-7669ff359664', '68f2a6b1-d61f-4bbe-b5b0-9746458127f6', 1, 1, 10, 164.80, '2026-03-25 01:26:24.508191+00'),
	('33322394-ab5a-43cb-8072-b66e70d5ded8', '496c3e6e-7737-402b-a428-7669ff359664', '1d62e8f8-7e5c-4d2a-a4c2-f15aa836c420', 1, 1, 4.11, 70.56, '2026-03-25 01:26:24.508191+00'),
	('01aa0ff0-9c51-4176-92c4-79daf9d4807a', '496c3e6e-7737-402b-a428-7669ff359664', '71242d44-cbd3-4085-98a6-55a95bc07c6b', 1, 1, 8.02, 133.12, '2026-03-25 01:26:24.508191+00'),
	('58bccc0f-7012-429b-a1fc-298445bfb44e', '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '5df8dc91-66b2-4341-8838-e69867bf54cf', 1, 1, 8, 396.00, '2026-03-24 23:10:44.28012+00'),
	('09727f0e-85d4-4d64-bf27-605f51a9a7b5', '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '0cb5dff0-95a4-465e-b981-1013b712a481', 1, 1, 10, 420.00, '2026-03-24 23:10:44.28012+00'),
	('ef286193-836b-4fea-bf59-4ffc925df522', '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '6b64c6d1-e86b-4938-ac42-b7a59a738d2e', 1, 1, 5.94, 371.28, '2026-03-24 23:10:44.28012+00'),
	('8122cdcd-32c5-4a1d-9fb9-fc8ccf60cb51', '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '9d6e94f2-291f-4037-b549-fdbbbd86e761', 1, 1, 4.77, 357.24, '2026-03-24 23:10:44.28012+00'),
	('340d8640-e1ee-444d-8ff1-50a966daad10', '53eec270-c523-4c90-9a9f-53bb13e2782b', 'ff22c827-0162-4b68-b43d-1c1a93f00630', 1, 0, 15, 0, '2026-03-29 23:16:12.199577+00'),
	('13c08656-d12f-4442-a208-93273971c848', '53eec270-c523-4c90-9a9f-53bb13e2782b', 'b57c61ab-11fd-44b4-859d-97c4c325c389', 1, 0, 15, 0, '2026-03-29 23:16:12.199577+00'),
	('04a5c6f8-b186-47ad-8898-3012b2af191f', '043e7298-11a1-402f-963b-b5ed47365672', 'ff22c827-0162-4b68-b43d-1c1a93f00630', 2, 0, 15, 0, '2026-03-29 23:31:48.069515+00'),
	('d01f425f-2825-446b-8659-6fdbceb7460f', 'c90f44d2-0b16-407e-9282-4d783a06a452', 'ff22c827-0162-4b68-b43d-1c1a93f00630', 1, 0, 10, 0, '2026-03-30 13:24:52.634643+00'),
	('1b5ab427-0e56-4dfc-90d3-67e5826df08e', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '407ebf95-ef6d-4932-8c95-1d926438c620', 1, 1, 6.76, 113.28, '2026-03-25 21:02:52.116622+00'),
	('b8510b91-a024-4e68-898c-e001590e34ba', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'e7aa2e4d-9719-4591-9706-8fc9c8332a99', 1, 1, 5.18, 88.00, '2026-03-25 21:02:52.116622+00'),
	('0e1a4603-27a0-4a64-86e9-80f743a8d8f6', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '6a129013-db86-477f-b0d2-efe6b60bcfe8', 1, 1, 7.97, 132.64, '2026-03-25 21:02:52.116622+00'),
	('5a857576-dc47-453d-8422-8c23d82ed7f0', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '47bbf68f-17da-4d5b-8beb-74a3810e9d4d', 1, 1, 4.1, 70.72, '2026-03-25 21:02:52.116622+00'),
	('4777cca0-5f44-402d-a984-9172810b7a43', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '7b7aee38-988e-46f0-b2b9-fda5e0b517b0', 1, 1, 4.38, 75.20, '2026-03-25 21:02:52.116622+00'),
	('369f7d21-f449-4335-8809-fbd9c3886b43', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '98666afb-4e09-4206-8ea7-69d8345f25b3', 1, 1, 6.31, 106.08, '2026-03-25 21:02:52.116622+00'),
	('a30aafd0-050a-44f0-b3d6-4e824bdffdc8', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'cf9c484d-4848-4c19-8d21-4ba284205f5d', 1, 1, 7.34, 122.56, '2026-03-25 21:02:52.116622+00'),
	('c70093ee-0e28-4e6d-a375-e23afee768bf', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'd9679a92-054b-435f-8628-26405ec015af', 1, 1, 7.34, 122.56, '2026-03-25 21:02:52.116622+00'),
	('37041a7b-b4b4-4b6d-9188-16724834bab8', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', '48c23d49-0a2d-4cb8-a33d-65afcc145d10', 1, 1, 7.34, 122.56, '2026-03-25 21:02:52.116622+00'),
	('272366cc-26ac-4b04-a075-8331ecd8532d', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'ff22c827-0162-4b68-b43d-1c1a93f00630', 1, 1, 6.28, 105.60, '2026-03-25 21:02:52.116622+00'),
	('ecd0772e-2672-4245-a910-05340d6b4cf2', 'e8a94bc6-4a21-4524-99c3-20fc0c119545', 'b57c61ab-11fd-44b4-859d-97c4c325c389', 1, 1, 6.28, 105.60, '2026-03-25 21:02:52.116622+00'),
	('1bd22654-fa91-44a4-a3cb-acea59c544da', '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '19815bd2-0fff-46bc-abff-f8a4aeac1694', 1, 1, 5.65, 367.80, '2026-03-24 23:10:44.28012+00'),
	('cc26eb93-a737-40f3-a1f3-c7cbe7ed4945', '3043aca4-4a0a-4a50-887b-2b1b6238e8af', '60b18f19-0739-43ea-9f0a-dc03b710c01d', 1, 1, 7.53, 390.36, '2026-03-24 23:10:44.28012+00'),
	('78a8ef66-e332-4349-9709-05542a4e0426', '3043aca4-4a0a-4a50-887b-2b1b6238e8af', 'ba78ff8e-d801-4a7a-bdf1-953bb8ff9937', 1, 1, 8, 396.00, '2026-03-24 23:10:44.28012+00'),
	('c3d366cd-c349-459b-aa8c-a0b360bd952c', '333d3e81-1e71-4e5e-aafc-62b98aef2a88', 'b57c61ab-11fd-44b4-859d-97c4c325c389', 1, 1, 6, 483.00, '2026-03-30 13:47:40.140348+00'),
	('8ebfaabe-fc26-4aff-8f1a-c112b9ffd5db', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '4998b6c8-b698-4323-8972-3db12cef4510', 1, 0, 4.27, 0, '2026-04-01 02:18:53.161871+00'),
	('b120eb1b-f47b-43c3-9956-e99cb9eef8cf', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '81587715-2409-45cb-a0e8-12ee7e9acb02', 1, 0, 4.27, 0, '2026-04-01 02:18:53.161871+00'),
	('63de8c68-d63a-402a-b99a-1acd751600d3', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'd1f2cc74-02df-4d24-9509-9fde52221dc9', 1, 0, 3.75, 0, '2026-04-01 02:18:53.161871+00'),
	('b956d1aa-a163-423f-b4d4-e709579d3ee2', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '01b25435-3129-40f9-8599-fefa7234ce77', 1, 0, 3.94, 0, '2026-04-01 02:18:53.161871+00'),
	('3d5676c5-8c4e-4672-976d-664bd48e3498', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'a367206a-297e-4420-8098-1fc698fcd072', 1, 0, 3.94, 0, '2026-04-01 02:18:53.161871+00'),
	('1ceb0d99-ab6b-4104-ba81-fcc5f6ab34e7', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '4feccfe9-14a4-46c7-bc53-420dddf0dda2', 1, 0, 3.96, 0, '2026-04-01 02:18:53.161871+00'),
	('a8dce677-804b-4969-be2c-df8e514af05d', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'd754f32b-d350-471d-bcd3-19e4e44df258', 1, 0, 4.32, 0, '2026-04-01 02:18:53.161871+00'),
	('5ec8b60f-4817-4dfc-982b-abd9b206d74c', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'f9105962-eef2-459a-9725-cb2aec4e1c93', 1, 0, 4.32, 0, '2026-04-01 02:18:53.161871+00'),
	('86afe776-251f-4027-bbb3-16c73a91aa65', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '0d26d7ba-8ad7-4da6-891f-fc234846fb41', 1, 0, 4.06, 0, '2026-04-01 02:18:53.161871+00'),
	('f0b9d92a-ea1d-484d-ad48-b3fb85800285', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '49d4a455-a1f5-42df-8140-25af0ffc5aba', 1, 0, 4.06, 0, '2026-04-01 02:18:53.161871+00'),
	('a5f7b3b8-6940-47a3-99d9-f49b98db005b', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'f497fad2-49be-4448-9ca0-cf5cf546fdca', 1, 0, 4.5, 0, '2026-04-01 02:18:53.161871+00'),
	('9712a0c2-a505-4860-913b-294b67b28358', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'afeefdb2-d5a9-4c44-8ee4-282da6c29a14', 1, 0, 4.06, 0, '2026-04-01 02:18:53.161871+00'),
	('e7557c28-6236-4d61-8bad-86224835db9a', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '4e161add-aef6-49bc-9848-ef55e67b3477', 1, 0, 4.5, 0, '2026-04-01 02:18:53.161871+00'),
	('f358d6c1-2d14-4efa-b78f-8b5cf861bd52', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'de3d262b-57b0-43c5-8a30-93dfd1c2cd74', 1, 0, 2.05, 0, '2026-04-01 02:18:53.161871+00'),
	('07826fe4-ece8-47f9-8e3b-8d9782780e2f', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '09739dca-dcaa-4684-80c0-3d85ac852830', 1, 0, 2.82, 0, '2026-04-01 02:18:53.161871+00'),
	('9a7328fb-5b8f-4274-8418-7fef8c91c4ac', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'a9f43914-f318-4a32-8c1e-c9042155e209', 2, 0, 3.36, 0, '2026-04-01 02:18:53.161871+00'),
	('616e1d44-0e87-4bf1-babe-55e2c4cd014e', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '1d397f6d-f117-4bf4-9016-4d656c6d71cf', 1, 0, 3.36, 0, '2026-04-01 02:18:53.161871+00'),
	('4ba2b373-c98a-4935-8806-d06a058b0d52', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '3ae5f3f4-6963-4351-af21-6e3140bddca1', 1, 0, 3.36, 0, '2026-04-01 02:18:53.161871+00'),
	('e82d2248-3c64-4896-8149-4b87dab10edc', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '16b5cab5-9400-4bc8-a7d7-bc761df4b115', 1, 0, 3.54, 0, '2026-04-01 02:18:53.161871+00'),
	('db806352-f1ab-46d1-9915-fbd577496820', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '0ba426ea-589c-4d3a-a3f3-1b94815b8e8a', 1, 0, 3.05, 0, '2026-04-01 02:18:53.161871+00'),
	('0f7e46ae-789b-4297-8dd8-7742eab21b05', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '7559a786-5582-43a2-87ea-ff57e082f637', 1, 0, 3.26, 0, '2026-04-01 02:18:53.161871+00'),
	('98da2712-1546-4ab4-bf49-ae3ee6db1b53', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'a975e4ba-5de6-43f5-be65-3332e373372c', 1, 0, 6.1, 0, '2026-04-01 02:18:53.161871+00'),
	('ddbe23a7-8c43-400a-8b64-22230ca11881', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '427da570-3693-426c-99db-856c54f4037f', 1, 0, 6.09, 0, '2026-04-01 02:18:53.161871+00'),
	('bdc54875-381b-4ebe-af94-36e313a5b163', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '25189c6d-d3b3-49f0-9e39-dc944528eaf7', 1, 0, 3.72, 0, '2026-04-01 02:18:53.161871+00'),
	('02ee9774-2dde-4c6c-b395-a53b4caaa8ad', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'c1bc9f28-fc58-4514-a22a-8ab6cbbfa134', 1, 0, 3.06, 0, '2026-04-01 02:18:53.161871+00'),
	('a465fcbe-dc75-45c9-ba27-4e965effd2e8', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '7e6ef019-f75b-4e1f-a837-d8eec35d21ee', 1, 0, 3.06, 0, '2026-04-01 02:18:53.161871+00'),
	('3f6d260b-66a7-4c24-b78e-fc26b876bdfa', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '7b8fba33-0abd-46f9-bb64-725041524ae3', 1, 0, 3.06, 0, '2026-04-01 02:18:53.161871+00'),
	('5f4494c3-dada-4b91-93f1-59269685230a', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '8753549d-d271-4fa0-b51a-c4962b354a2d', 1, 0, 3.06, 0, '2026-04-01 02:18:53.161871+00'),
	('4ff43749-1a08-443b-80c8-f693d49bd29e', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '6dc723a0-8b3c-4570-a5be-b8a42b0997e0', 1, 0, 4.47, 0, '2026-04-01 02:18:53.161871+00'),
	('8090fe1c-678e-4b12-9ea7-6c99c43a9d08', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'b73442ef-bbd0-4f28-b4d2-5a843c9b248a', 1, 0, 4.47, 0, '2026-04-01 02:18:53.161871+00'),
	('042c619e-add4-4454-900d-5f864d9e8416', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '89e485ce-9820-436f-acf7-1ae58f8f095f', 1, 0, 3.64, 0, '2026-04-01 02:18:53.161871+00'),
	('6b25635f-c082-47a3-9678-f3e4502c1ee8', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'aa305b13-7727-4419-ac8b-7330d5b1a2ba', 1, 0, 3.64, 0, '2026-04-01 02:18:53.161871+00'),
	('e18443d6-8919-4f4d-b67b-470a26666d54', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'ed717245-502b-435d-8305-a41f54a8043d', 1, 0, 2.38, 0, '2026-04-01 02:18:53.161871+00'),
	('1af16bfb-dcd1-4a16-9777-ecbfd578ce11', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'bfefbdad-96ba-4991-aa2a-f1005e7cbf19', 1, 0, 3.5, 0, '2026-04-01 02:18:53.161871+00'),
	('285eb01a-a11b-4b9f-997a-d0745e26ff44', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'b2f2cd9d-08a4-49de-9544-0f640a1f27ec', 1, 0, 3.14, 0, '2026-04-01 02:18:53.161871+00'),
	('fae7a654-e7ba-4e8c-a787-9a692ac24421', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '77ce2f11-e9ba-496a-b11f-65947ef33ba3', 1, 0, 3.36, 0, '2026-04-01 02:18:53.161871+00'),
	('e4b4f666-3b8d-47a1-954b-eb5aa570a514', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '8aa46d67-9f08-4c11-b8ea-1c1a955bd06b', 1, 0, 3.14, 0, '2026-04-01 02:18:53.161871+00'),
	('efe1c29e-ae04-4807-8568-359cc14ccccb', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'cad87ea8-8f21-437e-ae90-f409ec61645e', 1, 0, 3.3, 0, '2026-04-01 02:18:53.161871+00'),
	('060ccd53-da63-44af-92bd-3a07fed66d9c', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'ab7f7c6f-3197-45be-9e92-721657e72b2e', 1, 0, 3.03, 0, '2026-04-01 02:18:53.161871+00'),
	('4bb42fd4-fea3-42a9-9104-670ec0fbbb1e', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'ba88b620-5888-4bd7-83f1-d4835af7afdb', 1, 0, 3.29, 0, '2026-04-01 02:18:53.161871+00'),
	('deaffa83-50f4-4d7a-8625-2ef4f34dbfe6', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '595c2f56-edd5-41d6-b8c9-c29ba179a86f', 1, 0, 3.29, 0, '2026-04-01 02:18:53.161871+00'),
	('88dbc709-e83b-495c-b6ab-f5ece3a5d480', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '41ab6f27-9520-466b-978f-37a145f6f068', 1, 0, 3.94, 0, '2026-04-01 02:18:53.161871+00'),
	('717edd71-c39d-43c0-91e5-00c62cae91bc', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'd106f349-76e6-47da-bb3d-5a74cb378053', 1, 0, 3.94, 0, '2026-04-01 02:18:53.161871+00'),
	('94e409d0-3710-4008-a492-2c14ce8e850e', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '067e56b6-19d7-481a-a326-ae2b5ac41e37', 1, 0, 3.94, 0, '2026-04-01 02:18:53.161871+00'),
	('1c81b20e-fb9a-458b-b090-a048488e2fe6', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '4bc17ac5-5093-4aac-bd42-810c516124b6', 1, 0, 3.26, 0, '2026-04-01 02:18:53.161871+00'),
	('0a7af197-2a65-4501-9f76-2e73c2e3154b', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '19083454-080b-4c99-90b5-04829f0bd237', 1, 0, 3.26, 0, '2026-04-01 02:18:53.161871+00'),
	('87bf2642-fe65-44db-b5e0-5e5bb1144b0b', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'ae6b0da4-eeef-4900-b8c9-d75c022f30e8', 1, 0, 6.17, 0, '2026-04-01 02:18:53.161871+00'),
	('106cc7e5-0f8c-44d7-ad6e-0ef9d7f095d0', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '62906e12-b4c0-4e66-b6eb-2f3a739a98de', 1, 0, 6.17, 0, '2026-04-01 02:18:53.161871+00'),
	('a327ff57-781f-43ae-a92e-cfa1e6211b48', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '01bd6c92-84dc-4d19-8ec7-d48347c9be42', 1, 0, 2.47, 0, '2026-04-01 02:18:53.161871+00'),
	('1ae696ac-1218-4fd5-8a41-2f68a3f7eb8e', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '98a8272e-caaf-48b7-aa87-9570bee828ae', 1, 0, 2.47, 0, '2026-04-01 02:18:53.161871+00'),
	('295a9f31-1919-4cf8-bcb2-1ab021755934', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'a2845854-e2b7-4c45-90ac-0fc17c1cd71f', 1, 0, 3.97, 0, '2026-04-01 02:18:53.161871+00'),
	('d232e4c0-cd73-41a8-bb2e-400bac74261f', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '451a4627-4f81-4255-81ec-60f403ff03b8', 1, 0, 3.97, 0, '2026-04-01 02:18:53.161871+00'),
	('ec8889bb-9c60-442a-861c-44c1bbd5be9e', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'b474d23f-11e6-43a3-9248-db649be0c391', 1, 0, 3.5, 0, '2026-04-01 02:18:53.161871+00'),
	('c74f8e8d-e5b3-4630-ba29-2a565a1d0268', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '0eb4ca45-be6a-41ab-84ae-06896cb6be85', 1, 0, 5.57, 0, '2026-04-01 02:18:53.161871+00'),
	('7c0ec67f-e57b-4e40-ac8f-bf33c9ac32da', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '75d37046-5005-4143-b330-6e84b611c02e', 1, 0, 5.57, 0, '2026-04-01 02:18:53.161871+00'),
	('cddab990-4814-4cdf-8fd3-4c78d9da5856', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'b6185250-a5c7-4cc1-9dcd-3275d671a377', 1, 0, 4.13, 0, '2026-04-01 02:18:53.161871+00'),
	('d5c0538a-c660-4303-b6d2-ea7d457954ac', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '55698e32-29d2-4702-921e-027dbafdc153', 1, 0, 2.16, 0, '2026-04-01 02:18:53.161871+00'),
	('63696ff3-803d-4b4e-856d-9d034a92d343', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'd6093c02-c396-4466-bf82-f4e518fc0105', 1, 0, 5.16, 0, '2026-04-01 02:18:53.161871+00'),
	('22751a4c-288f-4337-b9b9-f276600cdc41', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'b95166a4-e4a4-45ff-9384-02b7bf009f93', 1, 0, 5.03, 0, '2026-04-01 02:18:53.161871+00'),
	('ebce7bc2-defd-451f-9367-af9fc4fd90f8', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'cdc5437d-1798-4cf5-99fb-a79835919afc', 1, 0, 3.72, 0, '2026-04-01 02:18:53.161871+00'),
	('37afb10b-be7d-48b8-a137-106f82f8f863', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '38f3dc4e-bd83-4599-b881-af323b4a5f50', 1, 0, 3.46, 0, '2026-04-01 02:18:53.161871+00'),
	('5a4d5fbb-6fb2-4535-b8dc-00bbabfbc309', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '7a766398-213e-433c-8ab6-57287d7d9045', 1, 0, 4.46, 0, '2026-04-01 02:18:53.161871+00'),
	('334e3430-4423-4ab3-9a78-d5888c05bf6e', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '15233468-ca0a-4ad5-ad7c-eb94b01b9962', 1, 0, 2.81, 0, '2026-04-01 02:18:53.161871+00'),
	('c646a613-ce10-4f0e-923e-c059b489c530', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '3e03b7ab-d823-4cf8-b0f2-34ba1f1357a8', 1, 0, 3.05, 0, '2026-04-01 02:18:53.161871+00'),
	('e5fbd8fa-3182-4dbe-880b-f88e243836d9', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '00ad0b26-99a2-42c3-9ced-6015b6b63269', 1, 0, 5.16, 0, '2026-04-01 02:18:53.161871+00'),
	('0aa834d5-9bce-4a46-95ce-06b0e2887f37', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'db79abc7-20f7-480c-ad95-bc265e597e63', 1, 0, 3.69, 0, '2026-04-01 02:18:53.161871+00'),
	('f40a7628-4838-4cd5-92b0-5061936f0f20', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '55230c4f-a2fc-4b50-82f8-abf62172faf7', 1, 0, 3.71, 0, '2026-04-01 02:18:53.161871+00'),
	('a0776f01-cf66-48f5-b322-b68bf68fa095', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '8139d4d9-3678-4367-849f-7cb382860ae3', 1, 0, 3.87, 0, '2026-04-01 02:18:53.161871+00'),
	('e4a37519-5131-4327-8476-bfd4dd43027d', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '67407a0b-8f32-437c-aa9d-9da5d41b739c', 1, 0, 3.03, 0, '2026-04-01 02:18:53.161871+00'),
	('b04ad64e-f08b-4e9e-9fe3-1551540958f2', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '7636e065-e66b-48f9-a4d2-299dbff6abc6', 1, 0, 3.96, 0, '2026-04-01 02:18:53.161871+00'),
	('3727a59d-7e90-434f-83d5-cf239beaa9aa', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '40bdd9ad-b9be-4cd6-aeec-b9b65d4d637b', 1, 0, 2.19, 0, '2026-04-01 02:18:53.161871+00'),
	('ea14ec49-dd9b-467c-8a9c-05eaa59baecf', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '75edc844-3663-4488-842a-6a418ad53a78', 1, 0, 2.78, 0, '2026-04-01 02:18:53.161871+00'),
	('5b727bbe-5701-41f5-8727-84850c927f3c', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '36ef3d5e-7217-4f10-9c5a-652834d5657a', 1, 0, 5.05, 0, '2026-04-01 02:18:53.161871+00'),
	('b4b71bd7-25f9-4aa4-ae21-03472a46cc79', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'af7382ad-ad03-4f7e-8279-32d39561a892', 1, 0, 3.94, 0, '2026-04-01 02:18:53.161871+00'),
	('e92bc518-73c1-47c1-afbe-7ffd078377e4', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '5eaee234-4083-4dee-b066-abc95949218d', 1, 0, 2.65, 0, '2026-04-01 02:18:53.161871+00'),
	('e5103109-eee8-4dc2-abf8-d0ba08f9df39', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '93d793f2-ec8a-4577-98bf-0e83912a8448', 1, 0, 2.63, 0, '2026-04-01 02:18:53.161871+00'),
	('4d0d128d-5869-4b3d-b318-17483db7dfbe', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'c69e1b68-5101-4a39-8633-8b16ef701dbb', 1, 0, 6.98, 0, '2026-04-01 02:18:53.161871+00'),
	('1a76519b-33c9-45e9-a59c-c528385c1d40', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '84d15f3d-3073-47a7-abae-83f8a07b6fb1', 1, 0, 3.59, 0, '2026-04-01 02:18:53.161871+00'),
	('2149ab7d-47c6-4e0b-b877-31391ff47e82', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '7777f2e7-3269-4311-b2ff-72236b23c08f', 1, 0, 3.81, 0, '2026-04-01 02:18:53.161871+00'),
	('6bd9716e-2150-4bca-9569-72543d5e46d0', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '2190d2a4-d6f1-4d61-99bb-cec63a7371ec', 1, 0, 5.05, 0, '2026-04-01 02:18:53.161871+00'),
	('ff881cc6-0fd7-4b1e-a15c-e6839ec69b15', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '66589f96-e3b4-46a3-ac01-c8d2a813331f', 1, 0, 5.05, 0, '2026-04-01 02:18:53.161871+00'),
	('29312ad3-a8d8-4652-997f-7d2bda424f31', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '4344ce1e-2ff1-4b64-846c-a2a6a38185ed', 1, 0, 4.83, 0, '2026-04-01 02:18:53.161871+00'),
	('19308cc2-ed02-412f-9679-f10bc9ae5c27', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'f7cf1f7e-b9be-4b5f-b747-969818c34bab', 1, 0, 5.08, 0, '2026-04-01 02:18:53.161871+00'),
	('6c00f66d-f8a1-47d8-926a-36c9b657f5ea', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', '41d5fbb8-5d84-4c52-8447-c4936fd02814', 1, 0, 4.52, 0, '2026-04-01 02:18:53.161871+00'),
	('5bac7485-19d5-4696-8700-20f394260c8d', 'd3d430ab-9b7b-4c59-a9c3-75ca1e5c14c6', 'b4504c64-b51f-45a7-98e8-c69f7232c51a', 1, 0, 4.91, 0, '2026-04-01 02:18:53.161871+00');


--
-- Data for Name: sale_items; Type: TABLE DATA; Schema: public; Owner: postgres
--

INSERT INTO "public"."sale_items" ("id", "sale_id", "variant_id", "quantity", "price", "created_at", "cost_price") VALUES
	('93ac4789-ed4a-4880-9b9a-3beb320fe821', '9a375817-38f2-483e-947a-57bc1dcf31f1', '1b673074-2a34-4c95-84e4-7e051651fb67', 1, 300, '2026-03-23 23:06:04.101771+00', 280.8),
	('0b76e864-ca3c-45d4-8dff-7c9a84326923', 'e5ecdb16-a2c2-4f11-8df2-96833095fd21', 'e4d75502-70c8-49e0-aa0a-67d553ffec67', 1, 300, '2026-03-23 23:07:04.050129+00', 241.2),
	('d8eeb816-73f6-442d-943a-addbaa5b1c98', '8b393753-8e03-4489-a393-109ae0d1203b', 'f310a353-37f8-4de6-beef-977714c72c2e', 1, 320, '2026-03-23 23:24:20.008909+00', 166.44),
	('43c35e99-bb2b-42a1-8ff3-59ecb922368c', 'bb68ee59-49e6-4e28-94c7-ca50f7ac0524', '68f2a6b1-d61f-4bbe-b5b0-9746458127f6', 1, 220, '2026-03-29 02:14:00.420479+00', 164.8),
	('3cc409d8-29e6-4465-b09d-987798769ffe', '6464c6c9-b594-4d28-bfaf-0636f9f723bd', '12c568bc-0b0b-4059-9516-fe7e55d0cedf', 1, 150, '2026-03-29 02:15:18.941376+00', 163.04),
	('494eb10c-ea3b-4188-998c-38179e75a793', '2b399fef-6eb9-4894-8204-b3c8dbbe288c', 'c20e0f7e-4f84-49ed-a3d9-d8303f6204fa', 1, 150, '2026-03-29 02:27:36.568433+00', 179.84),
	('6371b96d-ee28-4339-90fa-1a051ddbae92', '943b197a-05ae-40b5-b997-fedc9d0acd4a', 'bea60aed-f1a7-45bf-bac8-e74e132231e2', 1, 150, '2026-03-29 02:28:54.790898+00', 80.8),
	('6f201920-b7a1-4733-b96f-915d18a8daf1', 'bebfdf14-fc58-4d3d-abb9-09900662093f', '9c4b16f5-4709-44a3-83b4-d57e44f53a2c', 1, 200, '2026-03-29 02:37:21.65901+00', 140.8),
	('c2824998-1e90-4b42-8308-f1d424a78b1e', 'bb8f724b-9996-4eef-b273-f944247d9f15', '9c4b16f5-4709-44a3-83b4-d57e44f53a2c', 1, 200, '2026-03-29 02:46:37.172643+00', 140.8),
	('c17778b4-2a55-40a1-8af0-bab25d080472', '1c528ce4-19b3-412a-a167-ea991921e463', '9c4b16f5-4709-44a3-83b4-d57e44f53a2c', 1, 200, '2026-03-29 02:47:57.667621+00', 140.8),
	('ef8f4efa-6d54-464e-81ec-64d09cf580bb', '785f3cb1-992d-4e6c-9de4-f754b8922df6', '959be026-d010-4494-8fb7-bd0f03c1ef8d', 1, 200, '2026-03-29 17:09:00.282745+00', 140.8),
	('6383da93-34fa-4cbb-a7df-d4c0fc1a4914', '02924c08-e80c-4fa9-85a6-a823f44b1ab0', '497c0c42-703f-4610-ab24-61248951f390', 1, 250, '2026-03-29 18:06:57.505537+00', 130.56),
	('76d152f0-bbcb-4fda-ab86-1a45d6a691e9', 'a80509d2-1f82-4c58-b201-a5a48770e667', 'e9cf68a9-6ec1-4242-b618-7ca8b9c12c1e', 1, 150, '2026-03-29 19:01:04.297347+00', 116.8),
	('7b5d7b9e-12b9-4ba3-80d3-254ce4b2e5f6', '88003a18-6096-4d4c-974c-f62ea9b2108b', 'ed839953-0f0b-4311-ba13-9d0d73e7f668', 1, 300, '2026-03-30 13:38:19.91183+00', 111.6);


--
-- Data for Name: buckets; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--

INSERT INTO "storage"."buckets" ("id", "name", "owner", "created_at", "updated_at", "public", "avif_autodetection", "file_size_limit", "allowed_mime_types", "owner_id", "type") VALUES
	('product_images', 'product_images', NULL, '2026-03-21 18:13:17.803274+00', '2026-03-21 18:13:17.803274+00', true, false, NULL, NULL, NULL, 'STANDARD')
ON CONFLICT (id) DO NOTHING;


--
-- Data for Name: buckets_analytics; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: buckets_vectors; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: iceberg_namespaces; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: iceberg_tables; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: objects; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--

INSERT INTO "storage"."objects" ("id", "bucket_id", "name", "owner", "created_at", "updated_at", "last_accessed_at", "metadata", "version", "owner_id", "user_metadata") VALUES
	('523e7685-d428-48e0-9543-dae031bf2515', 'product_images', 'products/bbh8mh69wii-1774208954087.png', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-22 19:49:15.624358+00', '2026-03-22 19:49:15.624358+00', '2026-03-22 19:49:15.624358+00', '{"eTag": "\"7b6005f7cba9ae3852e4e80cb2f8b0b2\"", "size": 540246, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-03-22T19:49:15.519Z", "contentLength": 540246, "httpStatusCode": 200}', '2720d129-db00-4184-b89f-ba071af1c646', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('09f1f8de-4ebb-4008-af82-a42521fa97d2', 'product_images', 'products/7ll9xhnux7t-1774208955818.png', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-22 19:49:16.023264+00', '2026-03-22 19:49:16.023264+00', '2026-03-22 19:49:16.023264+00', '{"eTag": "\"68d8ed12a4f36f195bc7ce9ff569160f\"", "size": 793042, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-03-22T19:49:16.015Z", "contentLength": 793042, "httpStatusCode": 200}', 'bad26780-639f-42e6-ac0c-1aff51631328', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('9185ba15-05aa-4214-bf1f-c8cddd237cfc', 'product_images', 'products/kln4ueykwp-1774208956039.png', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-22 19:49:16.082659+00', '2026-03-22 19:49:16.082659+00', '2026-03-22 19:49:16.082659+00', '{"eTag": "\"7e3ed7ea6e07956f154320fe696a5bcf\"", "size": 769254, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-03-22T19:49:16.076Z", "contentLength": 769254, "httpStatusCode": 200}', '81e86d59-43d2-473b-b678-3dd85ada535b', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('09866c34-ade4-4113-9469-483b46ca81e4', 'product_images', 'products/5efhscb3vhw-1774208989393.png', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-22 19:49:49.661702+00', '2026-03-22 19:49:49.661702+00', '2026-03-22 19:49:49.661702+00', '{"eTag": "\"12ed6485d9271d0ed9348b95e8356ccd\"", "size": 1779793, "mimetype": "image/png", "cacheControl": "max-age=3600", "lastModified": "2026-03-22T19:49:49.649Z", "contentLength": 1779793, "httpStatusCode": 200}', '637b4c97-d0ec-4df4-9a1a-6d9df3c14e23', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('0fe73b7d-a560-4bcc-b122-dffcaf1a6d2e', 'product_images', 'products/75sq33me7f9-1774371680623.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-24 17:01:20.742844+00', '2026-03-24 17:01:20.742844+00', '2026-03-24 17:01:20.742844+00', '{"eTag": "\"4735a8bc90a75137818d4ab5c8d67d74\"", "size": 35072, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-24T17:01:20.737Z", "contentLength": 35072, "httpStatusCode": 200}', '1c508cc6-4f7a-4cb8-a3fb-db7caa4ac6af', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('767b0af4-9ef8-4773-9bee-28675d9a5997', 'product_images', 'products/mlfnyvq1xt-1774573564480.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:06:04.660101+00', '2026-03-27 01:06:04.660101+00', '2026-03-27 01:06:04.660101+00', '{"eTag": "\"0fdbbed5c73ea08b18e72605499f8cb1\"", "size": 22062, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:06:04.654Z", "contentLength": 22062, "httpStatusCode": 200}', 'e1cbd2cc-c673-4dca-bdb8-5fc7b61706fe', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('b93f1a3e-32ce-4d79-a48d-26aa891cc5ba', 'product_images', 'products/m4x7gprglal-1774573564738.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:06:04.755575+00', '2026-03-27 01:06:04.755575+00', '2026-03-27 01:06:04.755575+00', '{"eTag": "\"d64be65c576d1e0d70d0676436257d9d\"", "size": 35312, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:06:04.753Z", "contentLength": 35312, "httpStatusCode": 200}', 'd14924bf-96d6-425e-95f3-e311b7bdf9e5', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('5aa878a0-e2c3-4bf3-bffd-1bc217c8cd91', 'product_images', 'products/8ulivuwkrph-1774573586129.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:06:26.195181+00', '2026-03-27 01:06:26.195181+00', '2026-03-27 01:06:26.195181+00', '{"eTag": "\"6f9ec85f74008253f24d34b89d634444\"", "size": 24150, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:06:26.191Z", "contentLength": 24150, "httpStatusCode": 200}', '2f855aa9-7ae3-4bec-af57-b3631b54cc8d', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('3f244a87-8c36-42de-8457-6a5154dc8ed9', 'product_images', 'products/q324es9ead-1774573586318.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:06:26.333523+00', '2026-03-27 01:06:26.333523+00', '2026-03-27 01:06:26.333523+00', '{"eTag": "\"25c536aadaa60ecbd8d4bc534343b5f4\"", "size": 34722, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:06:26.331Z", "contentLength": 34722, "httpStatusCode": 200}', '8de67d8d-4872-479a-a0b4-130e8e744a53', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('0b44b033-ee45-4f0c-83c3-f00ba5800085', 'product_images', 'products/mo4bjqf822g-1774573606940.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:06:47.000884+00', '2026-03-27 01:06:47.000884+00', '2026-03-27 01:06:47.000884+00', '{"eTag": "\"c6f094774c57abcb49dbaa956e3c2c48\"", "size": 19870, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:06:46.997Z", "contentLength": 19870, "httpStatusCode": 200}', 'd0ae9a07-c097-4fc4-8111-1bc9398fa9e0', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('193957b0-7cda-478d-8e18-98cf631642d5', 'product_images', 'products/3ii9e5n0s4n-1774573607070.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:06:47.086598+00', '2026-03-27 01:06:47.086598+00', '2026-03-27 01:06:47.086598+00', '{"eTag": "\"1ed630be215e7e8ff28fdda5f9233244\"", "size": 19252, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:06:47.085Z", "contentLength": 19252, "httpStatusCode": 200}', '75fc4ad7-d9f8-4dcd-a2ef-4d2685062a17', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('184719c7-1f3a-4ecd-b0ff-cb2a96419cce', 'product_images', 'products/g6x1ivqzkgg-1774573626736.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:07:06.793512+00', '2026-03-27 01:07:06.793512+00', '2026-03-27 01:07:06.793512+00', '{"eTag": "\"267d231475c9fe47bce3c20082d03aec\"", "size": 55334, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:07:06.790Z", "contentLength": 55334, "httpStatusCode": 200}', '897c12ea-afed-4e1b-add8-9f6e87dba9af', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('6564e1ee-3ed3-457d-bd48-40063080c6f1', 'product_images', 'products/zb2fbaetdo-1774573626864.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:07:06.886464+00', '2026-03-27 01:07:06.886464+00', '2026-03-27 01:07:06.886464+00', '{"eTag": "\"bffe9a633d06b00c7cd13ddf8f550408\"", "size": 48700, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:07:06.884Z", "contentLength": 48700, "httpStatusCode": 200}', 'f7e6a04f-64a9-4a90-bf24-c7f61abbd63f', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('528634f5-5fdf-4f32-856a-acd09ed1533b', 'product_images', 'products/7gr91q6kjhx-1774573668396.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:07:48.443933+00', '2026-03-27 01:07:48.443933+00', '2026-03-27 01:07:48.443933+00', '{"eTag": "\"0fdbbed5c73ea08b18e72605499f8cb1\"", "size": 22062, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:07:48.440Z", "contentLength": 22062, "httpStatusCode": 200}', 'cfd25f13-f9c8-43cf-bf5a-1eee93335810', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('3dc7ada7-a9bd-4cc0-97a9-efabe85f67e3', 'product_images', 'products/vx66aksl2gk-1774573668522.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:07:48.528581+00', '2026-03-27 01:07:48.528581+00', '2026-03-27 01:07:48.528581+00', '{"eTag": "\"d64be65c576d1e0d70d0676436257d9d\"", "size": 35312, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:07:48.526Z", "contentLength": 35312, "httpStatusCode": 200}', 'daab4691-bc63-4c79-96a3-e6ee7864e7a3', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('72b03828-2274-483f-9087-7d0820b209f6', 'product_images', 'products/o06pyinz68a-1774573688113.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:08:08.170303+00', '2026-03-27 01:08:08.170303+00', '2026-03-27 01:08:08.170303+00', '{"eTag": "\"6f9ec85f74008253f24d34b89d634444\"", "size": 24150, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:08:08.167Z", "contentLength": 24150, "httpStatusCode": 200}', '78d8542f-289b-4898-bccd-a484af09f78a', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('0024d20e-3e3a-48f6-a31f-0741abf9ccfa', 'product_images', 'products/1rrnarbl9as-1774573688286.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:08:08.310599+00', '2026-03-27 01:08:08.310599+00', '2026-03-27 01:08:08.310599+00', '{"eTag": "\"25c536aadaa60ecbd8d4bc534343b5f4\"", "size": 34722, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:08:08.308Z", "contentLength": 34722, "httpStatusCode": 200}', '68adacc1-1c84-4a7e-b3ff-c54f3a65bc39', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('2998aa64-edab-4177-832a-a74adca51aeb', 'product_images', 'products/33tx08xfnbs-1774573712019.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:08:32.094362+00', '2026-03-27 01:08:32.094362+00', '2026-03-27 01:08:32.094362+00', '{"eTag": "\"c6f094774c57abcb49dbaa956e3c2c48\"", "size": 19870, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:08:32.090Z", "contentLength": 19870, "httpStatusCode": 200}', 'd2bb936a-82e2-4365-9853-27d0643e98ae', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('2ef96a3a-dea7-4131-a4ec-a37b7ba80bfd', 'product_images', 'products/cor9186apb6-1774573712164.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 01:08:32.183695+00', '2026-03-27 01:08:32.183695+00', '2026-03-27 01:08:32.183695+00', '{"eTag": "\"1ed630be215e7e8ff28fdda5f9233244\"", "size": 19252, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T01:08:32.181Z", "contentLength": 19252, "httpStatusCode": 200}', 'ad74577a-f9d3-4c40-991c-70640302655b', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('437d1022-084e-4f8f-b2bc-978f626fcbd2', 'product_images', 'products/6f6l835tf6b-1774616127880.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 12:55:27.940266+00', '2026-03-27 12:55:27.940266+00', '2026-03-27 12:55:27.940266+00', '{"eTag": "\"45207e194deff8d5120bbdd127440451\"", "size": 33836, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T12:55:27.932Z", "contentLength": 33836, "httpStatusCode": 200}', '8df3c95d-33c9-41e2-898e-52da8bb4039f', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('b651708f-8a41-4a43-897c-5081a8c68773', 'product_images', 'products/5op2zhjnfkq-1774616128033.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 12:55:28.049163+00', '2026-03-27 12:55:28.049163+00', '2026-03-27 12:55:28.049163+00', '{"eTag": "\"119a07ae3cf672395f0ba5c57681ab27\"", "size": 31272, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T12:55:28.047Z", "contentLength": 31272, "httpStatusCode": 200}', '3c3fdd22-59e7-4a1f-a5ae-e61041c65906', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('5afc054c-25c8-44da-9da4-a05cc3759ac6', 'product_images', 'products/hipd0a5zoct-1774616145476.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 12:55:45.544924+00', '2026-03-27 12:55:45.544924+00', '2026-03-27 12:55:45.544924+00', '{"eTag": "\"934b8271ba97be6eaf23dd3c9af7a1d9\"", "size": 110346, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T12:55:45.540Z", "contentLength": 110346, "httpStatusCode": 200}', 'f90f3b4c-d5f5-4bd7-83f2-314b978ef5ad', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('0cd2f1ec-2ecf-4738-af93-9b8c9a079b42', 'product_images', 'products/gbux1dpzohc-1774616145640.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 12:55:45.659182+00', '2026-03-27 12:55:45.659182+00', '2026-03-27 12:55:45.659182+00', '{"eTag": "\"93763abc19d14a0b5be33b2b175b971f\"", "size": 117548, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T12:55:45.656Z", "contentLength": 117548, "httpStatusCode": 200}', 'f1a161c1-6b38-4987-826a-5bb8b2f9bd9b', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('758714c3-f8ca-4af6-8d62-465b98de2d42', 'product_images', 'products/iglhlmt9jvg-1774616166659.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 12:56:06.714695+00', '2026-03-27 12:56:06.714695+00', '2026-03-27 12:56:06.714695+00', '{"eTag": "\"4682a4645b650dc92d2c29d2308ff566\"", "size": 90728, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T12:56:06.712Z", "contentLength": 90728, "httpStatusCode": 200}', 'd122c548-0e63-4fb0-9909-fe1416b3244f', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('018eb308-15ec-42b4-b05b-b4a92fd1782c', 'product_images', 'products/srziy6rci1-1774616166797.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 12:56:06.817011+00', '2026-03-27 12:56:06.817011+00', '2026-03-27 12:56:06.817011+00', '{"eTag": "\"79cb0a04984d1da780aeea3ada208584\"", "size": 87776, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T12:56:06.815Z", "contentLength": 87776, "httpStatusCode": 200}', '75efaf33-1a7f-4e98-906a-e462ac8ee953', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('b483f07e-d6de-42f4-95f3-3b6b652b6395', 'product_images', 'products/fijy3z49aye-1774616216231.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 12:56:56.3553+00', '2026-03-27 12:56:56.3553+00', '2026-03-27 12:56:56.3553+00', '{"eTag": "\"c4c001f24a61c94a1fe5001d9fd595cc\"", "size": 157780, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T12:56:56.347Z", "contentLength": 157780, "httpStatusCode": 200}', '1c2a9969-661f-442e-9efb-ded3d45931fd', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}'),
	('ff7eda76-1b00-4c05-b97f-1e6aa6e4b636', 'product_images', 'products/ev7txvmhtxb-1774616216558.webp', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '2026-03-27 12:56:56.593884+00', '2026-03-27 12:56:56.593884+00', '2026-03-27 12:56:56.593884+00', '{"eTag": "\"116c4283614056fdd6d41876bce5e798\"", "size": 151280, "mimetype": "image/webp", "cacheControl": "max-age=3600", "lastModified": "2026-03-27T12:56:56.589Z", "contentLength": 151280, "httpStatusCode": 200}', '6d98d82d-c6d3-4aa0-b540-302b1505880f', '91dc1499-74ec-44f2-b57b-4b37a14f24f1', '{}');


--
-- Data for Name: s3_multipart_uploads; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: s3_multipart_uploads_parts; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: vector_indexes; Type: TABLE DATA; Schema: storage; Owner: supabase_storage_admin
--



--
-- Data for Name: hooks; Type: TABLE DATA; Schema: supabase_functions; Owner: supabase_functions_admin
--



--
-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

--
-- Data for Name: audit_log_entries; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

INSERT INTO "auth"."audit_log_entries" ("instance_id", "id", "payload", "created_at", "ip_address") VALUES
	('00000000-0000-0000-0000-000000000000', '8b1e791d-c08a-4858-bedf-4cd4bc384cb6', '{"action":"user_signedup","actor_id":"00000000-0000-0000-0000-000000000000","actor_username":"service_role","actor_via_sso":false,"log_type":"team","traits":{"provider":"email","user_email":"admin@raquelboutique.com","user_id":"4aae635c-b504-4b7a-b824-7300d288e7cd","user_phone":""}}', '2026-04-01 16:41:43.096134+00', '')
ON CONFLICT (id) DO NOTHING;

--
-- Data for Name: users; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

INSERT INTO "auth"."users" ("id", "instance_id", "aud", "role", "email", "encrypted_password", "email_confirmed_at", "invited_at", "confirmation_token", "confirmation_sent_at", "recovery_token", "recovery_sent_at", "email_change_token_new", "email_change", "email_change_sent_at", "last_sign_in_at", "raw_app_meta_data", "raw_user_meta_data", "is_super_admin", "created_at", "updated_at", "phone", "phone_confirmed_at", "phone_change", "phone_change_token", "phone_change_sent_at", "email_change_token_current", "email_change_confirm_status", "banned_until", "reauthentication_token", "reauthentication_sent_at", "is_sso_user", "deleted_at", "is_anonymous") VALUES
	('4aae635c-b504-4b7a-b824-7300d288e7cd', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@raquelboutique.com', '$2a$10$7RhHot4h3AJgsEX9OuGAw.u6XPeJ0rcEOeazXljTU.MpRns5nWb/S', '2026-04-01 16:41:43.097896+00', NULL, '', NULL, '', NULL, '', '', NULL, '2026-04-01 16:43:18.113007+00', '{"provider": "email", "providers": ["email"]}', '{"email_verified": true}', NULL, '2026-04-01 16:41:43.090227+00', '2026-04-01 16:43:18.118656+00', NULL, NULL, '', '', NULL, '', 0, NULL, '', NULL, false, NULL, false)
ON CONFLICT (id) DO NOTHING;

--
-- Data for Name: identities; Type: TABLE DATA; Schema: auth; Owner: supabase_auth_admin
--

INSERT INTO "auth"."identities" ("provider_id", "user_id", "identity_data", "provider", "last_sign_in_at", "created_at", "updated_at", "id") VALUES
	('4aae635c-b504-4b7a-b824-7300d288e7cd', '4aae635c-b504-4b7a-b824-7300d288e7cd', '{"sub": "4aae635c-b504-4b7a-b824-7300d288e7cd", "email": "admin@raquelboutique.com", "email_verified": false, "phone_verified": false}', 'email', '2026-04-01 16:41:43.09433+00', '2026-04-01 16:41:43.094374+00', '2026-04-01 16:41:43.094374+00', '1014671d-9072-46c8-9e56-4a83970636ad')
ON CONFLICT (id) DO NOTHING;

--
-- Name: refresh_tokens_id_seq; Type: SEQUENCE SET; Schema: auth; Owner: supabase_auth_admin
--

SELECT pg_catalog.setval('"auth"."refresh_tokens_id_seq"', 44, true);


--
-- Name: hooks_id_seq; Type: SEQUENCE SET; Schema: supabase_functions; Owner: supabase_functions_admin
--

SELECT pg_catalog.setval('"supabase_functions"."hooks_id_seq"', 1, false);


--
-- PostgreSQL database dump complete
--

-- \unrestrict fEs4FffSUsByOKJbxcIl6GxJCikXKskz8Vhb0ZIAoFzhWEVW7apStGxc2prewhC

RESET ALL;
