-- NASHWA's tables as they were when Prisma took over (December 2026).
-- Databases made before this point already have them: `npm run db` marks this
-- migration as done there instead of running it.

CREATE TABLE public.campus_event (
    event_uid character varying(50) NOT NULL,
    admin_uid character varying(50),
    shop_uid character varying(50) DEFAULT NULL::character varying,
    title character varying(255) NOT NULL,
    description text,
    image_url text,
    host_name character varying(255) DEFAULT NULL::character varying,
    university_uid character varying(50),
    event_kind character varying(20) DEFAULT 'other'::character varying NOT NULL,
    venue character varying(255) NOT NULL,
    start_at timestamp with time zone DEFAULT now(),
    ends_at timestamp with time zone NOT NULL,
    is_active boolean DEFAULT true,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT campus_event_kind_check CHECK (((event_kind)::text = ANY ((ARRAY['food_feast'::character varying, 'pitha_utsob'::character varying, 'carnival'::character varying, 'fair'::character varying, 'cultural'::character varying, 'other'::character varying])::text[])))
);
CREATE TABLE public.chat_message (
    message_uid character varying(50) NOT NULL,
    sender_uid character varying(50),
    receiver_uid character varying(50),
    shop_uid character varying(50),
    sender_role character varying(20) DEFAULT 'customer'::character varying NOT NULL,
    product_ref_uid character varying(50),
    message_type character varying(30) DEFAULT 'text'::character varying,
    message_text text NOT NULL,
    image_url text,
    form_data jsonb,
    is_read boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT chat_message_message_type_check CHECK (((message_type)::text = ANY ((ARRAY['text'::character varying, 'image'::character varying, 'product_ref'::character varying, 'order_form'::character varying])::text[]))),
    CONSTRAINT chat_message_sender_role_check CHECK (((sender_role)::text = ANY ((ARRAY['customer'::character varying, 'seller'::character varying])::text[])))
);
CREATE TABLE public.comment_reaction (
    comment_uid character varying(50) NOT NULL,
    user_uid character varying(50) NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);
CREATE TABLE public.commission_change (
    id integer NOT NULL,
    shop_uid character varying(50),
    old_percent numeric(5,2),
    new_percent numeric(5,2),
    changed_by character varying(50),
    note character varying(200),
    created_at timestamp with time zone DEFAULT now()
);
CREATE SEQUENCE public.commission_change_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
ALTER SEQUENCE public.commission_change_id_seq OWNED BY public.commission_change.id;
CREATE TABLE public.event_interest (
    event_uid character varying(50) NOT NULL,
    user_uid character varying(50) NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);
CREATE TABLE public.event_product (
    id integer NOT NULL,
    event_uid character varying(50),
    product_uid character varying(50),
    shop_uid character varying(50),
    status character varying(20) DEFAULT 'pending'::character varying,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT event_product_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'rejected'::character varying])::text[])))
);
CREATE SEQUENCE public.event_product_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
ALTER SEQUENCE public.event_product_id_seq OWNED BY public.event_product.id;
CREATE TABLE public.notification (
    notif_uid character varying(50) NOT NULL,
    user_uid character varying(50),
    shop_uid character varying(50) DEFAULT NULL::character varying,
    type character varying(50) NOT NULL,
    title character varying(255) NOT NULL,
    body text NOT NULL,
    link text,
    image_url text,
    is_read boolean DEFAULT false,
    created_at timestamp with time zone DEFAULT now()
);
CREATE TABLE public.order_request (
    order_uid character varying(50) NOT NULL,
    shop_uid character varying(50),
    buyer_uid character varying(50),
    customer_name character varying(100) NOT NULL,
    customer_email character varying(255) NOT NULL,
    customer_phone character varying(30) NOT NULL,
    delivery_address text NOT NULL,
    city character varying(100) DEFAULT NULL::character varying,
    postal_code character varying(20) DEFAULT NULL::character varying,
    note text,
    delivery_type character varying(30) DEFAULT 'standard'::character varying,
    payment_method character varying(30) DEFAULT 'cod'::character varying,
    subtotal numeric(12,2) DEFAULT 0 NOT NULL,
    delivery_charge numeric(12,2) DEFAULT 0 NOT NULL,
    total_amount numeric(12,2) DEFAULT 0 NOT NULL,
    platform_fee numeric(12,2) DEFAULT 0 NOT NULL,
    fee_percent numeric(5,2) DEFAULT NULL::numeric,
    currency character varying(10) DEFAULT 'BDT'::character varying,
    stock_taken boolean DEFAULT false NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying,
    created_at timestamp with time zone DEFAULT now(),
    updated_at timestamp with time zone DEFAULT now(),
    CONSTRAINT order_request_delivery_type_check CHECK (((delivery_type)::text = ANY ((ARRAY['standard'::character varying, 'on_campus'::character varying])::text[]))),
    CONSTRAINT order_request_payment_method_check CHECK (((payment_method)::text = 'cod'::text)),
    CONSTRAINT order_request_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'confirmed'::character varying, 'cancelled'::character varying, 'completed'::character varying])::text[])))
);
CREATE TABLE public.order_request_item (
    id integer NOT NULL,
    order_uid character varying(50),
    product_uid character varying(50),
    product_title character varying(255) NOT NULL,
    variant character varying(255) DEFAULT NULL::character varying,
    unit_price numeric(12,2) NOT NULL,
    quantity integer DEFAULT 1 NOT NULL,
    line_total numeric(12,2) DEFAULT 0 NOT NULL
);
CREATE SEQUENCE public.order_request_item_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
ALTER SEQUENCE public.order_request_item_id_seq OWNED BY public.order_request_item.id;
CREATE TABLE public.otp (
    otp_id integer NOT NULL,
    user_uid character varying(50),
    email character varying(255) NOT NULL,
    otp_hash text NOT NULL,
    purpose character varying(30) NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    attempts integer DEFAULT 0 NOT NULL
);
CREATE SEQUENCE public.otp_otp_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
ALTER SEQUENCE public.otp_otp_id_seq OWNED BY public.otp.otp_id;
CREATE TABLE public.partner_university (
    university_uid character varying(50) NOT NULL,
    university_name character varying(255) NOT NULL,
    subtitle character varying(255) DEFAULT NULL::character varying,
    description text,
    logo_url text,
    cover_url text,
    institution_type character varying(30) DEFAULT 'other'::character varying NOT NULL,
    short_name character varying(30),
    city character varying(60),
    status character varying(10) DEFAULT 'approved'::character varying NOT NULL,
    requested_by character varying(50),
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT partner_university_status_check CHECK (((status)::text = ANY ((ARRAY['approved'::character varying, 'pending'::character varying])::text[]))),
    CONSTRAINT partner_university_type_check CHECK (((institution_type)::text = ANY ((ARRAY['public_university'::character varying, 'private_university'::character varying, 'international_university'::character varying, 'polytechnic'::character varying, 'medical_college'::character varying, 'college'::character varying, 'school'::character varying, 'other'::character varying])::text[])))
);
CREATE TABLE public.platform_payment (
    payment_uid character varying(50) NOT NULL,
    shop_uid character varying(50) NOT NULL,
    amount numeric(14,2) NOT NULL,
    method character varying(20) NOT NULL,
    reference character varying(100) NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying NOT NULL,
    reviewed_by character varying(50),
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT platform_payment_amount_check CHECK ((amount > (0)::numeric)),
    CONSTRAINT platform_payment_method_check CHECK (((method)::text = ANY ((ARRAY['bkash'::character varying, 'nagad'::character varying, 'bank'::character varying])::text[]))),
    CONSTRAINT platform_payment_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'rejected'::character varying])::text[])))
);
CREATE TABLE public.platform_setting (
    key character varying(60) NOT NULL,
    value text NOT NULL,
    updated_at timestamp with time zone DEFAULT now()
);
CREATE TABLE public.product (
    product_uid character varying(50) NOT NULL,
    shop_uid character varying(50),
    title character varying(255) NOT NULL,
    description text,
    category character varying(100) DEFAULT NULL::character varying,
    product_type character varying(20) DEFAULT 'regular'::character varying,
    price numeric(12,2) DEFAULT 0 NOT NULL,
    original_price numeric(12,2) DEFAULT NULL::numeric,
    discount_percent numeric(5,2) DEFAULT 0,
    currency character varying(10) DEFAULT 'BDT'::character varying,
    inside_delivery_charge numeric(10,2) DEFAULT 0,
    outside_delivery_charge numeric(10,2) DEFAULT 0,
    free_on_campus_delivery boolean DEFAULT false,
    variants jsonb DEFAULT '[]'::jsonb,
    product_details jsonb DEFAULT '[]'::jsonb,
    status character varying(20) DEFAULT 'active'::character varying,
    status_before_review character varying(20),
    removed_by character varying(10),
    removed_reason text,
    removed_at timestamp with time zone,
    stock_count integer,
    sold_count integer DEFAULT 0,
    share_count integer DEFAULT 0,
    like_count integer DEFAULT 0,
    avg_rating numeric(3,2) DEFAULT 0,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT product_product_type_check CHECK (((product_type)::text = ANY ((ARRAY['regular'::character varying, 'preorder'::character varying, 'event'::character varying])::text[]))),
    CONSTRAINT product_status_check CHECK (((status)::text = ANY ((ARRAY['active'::character varying, 'hidden'::character varying, 'removed'::character varying, 'blocked'::character varying, 'event_pending'::character varying, 'under_review'::character varying])::text[]))),
    CONSTRAINT product_stock_check CHECK (((stock_count IS NULL) OR (stock_count >= 0)))
);
CREATE TABLE public.product_comment (
    comment_uid character varying(50) NOT NULL,
    product_uid character varying(50),
    author_uid character varying(50),
    author_role character varying(20) DEFAULT 'customer'::character varying NOT NULL,
    author_name character varying(255) NOT NULL,
    author_photo_url text,
    comment_text text NOT NULL,
    parent_comment_uid character varying(50),
    reply_to_name character varying(255) DEFAULT NULL::character varying,
    like_count integer DEFAULT 0,
    created_at timestamp with time zone DEFAULT now()
);
CREATE TABLE public.product_image (
    id integer NOT NULL,
    product_uid character varying(50),
    image_url text NOT NULL,
    "position" integer DEFAULT 0
);
CREATE SEQUENCE public.product_image_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
ALTER SEQUENCE public.product_image_id_seq OWNED BY public.product_image.id;
CREATE TABLE public.product_reaction (
    reaction_uid character varying(50) NOT NULL,
    product_uid character varying(50),
    user_uid character varying(50),
    reaction_type character varying(20) DEFAULT 'like'::character varying NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);
CREATE TABLE public.product_review (
    review_uid character varying(50) NOT NULL,
    product_uid character varying(50),
    order_uid character varying(50) DEFAULT NULL::character varying,
    user_uid character varying(50),
    rating integer NOT NULL,
    review_text text,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT product_review_rating_check CHECK (((rating >= 1) AND (rating <= 5)))
);
CREATE TABLE public.product_save (
    product_uid character varying(50) NOT NULL,
    user_uid character varying(50) NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);
CREATE TABLE public.report (
    report_uid character varying(50) NOT NULL,
    reporter_uid character varying(50),
    product_uid character varying(50),
    reason text NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying,
    action_taken text,
    created_at timestamp with time zone DEFAULT now(),
    CONSTRAINT report_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'resolved'::character varying, 'dismissed'::character varying])::text[])))
);
CREATE TABLE public.session (
    session_id character varying(50) NOT NULL,
    user_uid character varying(50),
    active_shop_uid character varying(50),
    token_hash text NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    is_revoked boolean DEFAULT false,
    device_type character varying(255),
    device_ip inet,
    browser_name character varying(255),
    os_name character varying(255),
    created_at timestamp with time zone DEFAULT now()
);
CREATE TABLE public.shop (
    shop_uid character varying(50) NOT NULL,
    owner_uid character varying(50),
    shop_name character varying(100) NOT NULL,
    shop_email character varying(255) NOT NULL,
    shop_phone character varying(20) NOT NULL,
    shop_location text NOT NULL,
    shop_description text NOT NULL,
    shop_bio text,
    cover_photo_url text,
    profile_photo_url text,
    nid_pdf_url text NOT NULL,
    instagram_url text,
    facebook_url text,
    whatsapp character varying(30) DEFAULT NULL::character varying,
    status character varying(20) DEFAULT 'pending'::character varying,
    avg_rating numeric(3,2) DEFAULT 0,
    follower_count integer DEFAULT 0,
    total_sales integer DEFAULT 0,
    total_revenue numeric(14,2) DEFAULT 0,
    platform_debt numeric(14,2) DEFAULT 0,
    last_payment_at timestamp with time zone,
    is_blocked boolean DEFAULT false,
    commission_percent numeric(5,2) DEFAULT NULL::numeric,
    is_paused boolean DEFAULT false NOT NULL,
    pause_note character varying(200) DEFAULT NULL::character varying,
    paused_until date,
    created_at timestamp with time zone DEFAULT now(),
    approved_at timestamp with time zone,
    debt_since timestamp with time zone,
    CONSTRAINT shop_commission_check CHECK (((commission_percent IS NULL) OR ((commission_percent >= (0)::numeric) AND (commission_percent <= (50)::numeric)))),
    CONSTRAINT shop_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'rejected'::character varying])::text[])))
);
CREATE TABLE public.shop_follow (
    shop_uid character varying(50) NOT NULL,
    user_uid character varying(50) NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);
CREATE TABLE public.shop_join_university (
    id integer NOT NULL,
    shop_uid character varying(50),
    university_uid character varying(50),
    student_id character varying(100) DEFAULT NULL::character varying,
    sid_pdf_url text NOT NULL,
    status character varying(20) DEFAULT 'pending'::character varying,
    created_at timestamp with time zone DEFAULT now(),
    approved_at timestamp with time zone,
    CONSTRAINT shop_join_university_status_check CHECK (((status)::text = ANY ((ARRAY['pending'::character varying, 'approved'::character varying, 'rejected'::character varying])::text[])))
);
CREATE SEQUENCE public.shop_join_university_id_seq
    AS integer
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1;
ALTER SEQUENCE public.shop_join_university_id_seq OWNED BY public.shop_join_university.id;
CREATE TABLE public.university_favorite (
    university_uid character varying(50) NOT NULL,
    user_uid character varying(50) NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);
CREATE TABLE public.users (
    uid character varying(50) NOT NULL,
    profile_photo_url text,
    cover_photo_url text,
    username character varying(50) NOT NULL,
    email character varying(255) NOT NULL,
    phone character varying(20) DEFAULT NULL::character varying,
    role character varying(20) DEFAULT 'customer'::character varying,
    auth_type character varying(20) DEFAULT 'local'::character varying,
    password_hash text,
    google_id character varying(255),
    is_verified boolean DEFAULT false,
    bio text,
    address text,
    city character varying(100) DEFAULT NULL::character varying,
    postal_code character varying(20) DEFAULT NULL::character varying,
    last_login timestamp with time zone,
    created_at timestamp with time zone DEFAULT now(),
    admin_token_version integer DEFAULT 0 NOT NULL,
    CONSTRAINT users_auth_type_check CHECK (((auth_type)::text = ANY ((ARRAY['local'::character varying, 'google'::character varying])::text[]))),
    CONSTRAINT users_role_check CHECK (((role)::text = ANY ((ARRAY['customer'::character varying, 'seller'::character varying, 'admin'::character varying])::text[])))
);
ALTER TABLE ONLY public.commission_change ALTER COLUMN id SET DEFAULT nextval('public.commission_change_id_seq'::regclass);
ALTER TABLE ONLY public.event_product ALTER COLUMN id SET DEFAULT nextval('public.event_product_id_seq'::regclass);
ALTER TABLE ONLY public.order_request_item ALTER COLUMN id SET DEFAULT nextval('public.order_request_item_id_seq'::regclass);
ALTER TABLE ONLY public.otp ALTER COLUMN otp_id SET DEFAULT nextval('public.otp_otp_id_seq'::regclass);
ALTER TABLE ONLY public.product_image ALTER COLUMN id SET DEFAULT nextval('public.product_image_id_seq'::regclass);
ALTER TABLE ONLY public.shop_join_university ALTER COLUMN id SET DEFAULT nextval('public.shop_join_university_id_seq'::regclass);
ALTER TABLE ONLY public.campus_event
    ADD CONSTRAINT campus_event_pkey PRIMARY KEY (event_uid);
ALTER TABLE ONLY public.chat_message
    ADD CONSTRAINT chat_message_pkey PRIMARY KEY (message_uid);
ALTER TABLE ONLY public.comment_reaction
    ADD CONSTRAINT comment_reaction_pkey PRIMARY KEY (comment_uid, user_uid);
ALTER TABLE ONLY public.commission_change
    ADD CONSTRAINT commission_change_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.event_interest
    ADD CONSTRAINT event_interest_pkey PRIMARY KEY (event_uid, user_uid);
ALTER TABLE ONLY public.event_product
    ADD CONSTRAINT event_product_event_uid_product_uid_key UNIQUE (event_uid, product_uid);
ALTER TABLE ONLY public.event_product
    ADD CONSTRAINT event_product_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.notification
    ADD CONSTRAINT notification_pkey PRIMARY KEY (notif_uid);
ALTER TABLE ONLY public.order_request_item
    ADD CONSTRAINT order_request_item_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.order_request
    ADD CONSTRAINT order_request_pkey PRIMARY KEY (order_uid);
ALTER TABLE ONLY public.otp
    ADD CONSTRAINT otp_pkey PRIMARY KEY (otp_id);
ALTER TABLE ONLY public.partner_university
    ADD CONSTRAINT partner_university_pkey PRIMARY KEY (university_uid);
ALTER TABLE ONLY public.platform_payment
    ADD CONSTRAINT platform_payment_pkey PRIMARY KEY (payment_uid);
ALTER TABLE ONLY public.platform_setting
    ADD CONSTRAINT platform_setting_pkey PRIMARY KEY (key);
ALTER TABLE ONLY public.product_comment
    ADD CONSTRAINT product_comment_pkey PRIMARY KEY (comment_uid);
ALTER TABLE ONLY public.product_image
    ADD CONSTRAINT product_image_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.product
    ADD CONSTRAINT product_pkey PRIMARY KEY (product_uid);
ALTER TABLE ONLY public.product_reaction
    ADD CONSTRAINT product_reaction_pkey PRIMARY KEY (reaction_uid);
ALTER TABLE ONLY public.product_reaction
    ADD CONSTRAINT product_reaction_product_uid_user_uid_key UNIQUE (product_uid, user_uid);
ALTER TABLE ONLY public.product_review
    ADD CONSTRAINT product_review_pkey PRIMARY KEY (review_uid);
ALTER TABLE ONLY public.product_review
    ADD CONSTRAINT product_review_product_uid_user_uid_key UNIQUE (product_uid, user_uid);
ALTER TABLE ONLY public.product_save
    ADD CONSTRAINT product_save_pkey PRIMARY KEY (product_uid, user_uid);
ALTER TABLE ONLY public.report
    ADD CONSTRAINT report_pkey PRIMARY KEY (report_uid);
ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_pkey PRIMARY KEY (session_id);
ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_token_hash_key UNIQUE (token_hash);
ALTER TABLE ONLY public.shop_follow
    ADD CONSTRAINT shop_follow_pkey PRIMARY KEY (shop_uid, user_uid);
ALTER TABLE ONLY public.shop_join_university
    ADD CONSTRAINT shop_join_university_pkey PRIMARY KEY (id);
ALTER TABLE ONLY public.shop_join_university
    ADD CONSTRAINT shop_join_university_shop_uid_key UNIQUE (shop_uid);
ALTER TABLE ONLY public.shop
    ADD CONSTRAINT shop_pkey PRIMARY KEY (shop_uid);
ALTER TABLE ONLY public.university_favorite
    ADD CONSTRAINT university_favorite_pkey PRIMARY KEY (university_uid, user_uid);
ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_email_key UNIQUE (email);
ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_google_id_key UNIQUE (google_id);
ALTER TABLE ONLY public.users
    ADD CONSTRAINT users_pkey PRIMARY KEY (uid);
CREATE INDEX campus_event_ends_idx ON public.campus_event USING btree (ends_at);
CREATE INDEX campus_event_university_idx ON public.campus_event USING btree (university_uid);
CREATE INDEX order_request_item_order ON public.order_request_item USING btree (order_uid);
CREATE INDEX order_request_shop_created ON public.order_request USING btree (shop_uid, created_at);
CREATE UNIQUE INDEX otp_one_per_purpose ON public.otp USING btree (user_uid, purpose);
CREATE UNIQUE INDEX partner_university_name_unique ON public.partner_university USING btree (lower((university_name)::text));
CREATE UNIQUE INDEX platform_payment_one_pending ON public.platform_payment USING btree (shop_uid) WHERE ((status)::text = 'pending'::text);
CREATE UNIQUE INDEX platform_payment_reference ON public.platform_payment USING btree (method, lower((reference)::text)) WHERE ((status)::text <> 'rejected'::text);
CREATE INDEX report_open_by_product ON public.report USING btree (product_uid) WHERE ((status)::text = 'pending'::text);
ALTER TABLE ONLY public.campus_event
    ADD CONSTRAINT campus_event_admin_uid_fkey FOREIGN KEY (admin_uid) REFERENCES public.users(uid) ON DELETE SET NULL;
ALTER TABLE ONLY public.campus_event
    ADD CONSTRAINT campus_event_shop_uid_fkey FOREIGN KEY (shop_uid) REFERENCES public.shop(shop_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.campus_event
    ADD CONSTRAINT campus_event_university_uid_fkey FOREIGN KEY (university_uid) REFERENCES public.partner_university(university_uid) ON DELETE SET NULL;
ALTER TABLE ONLY public.chat_message
    ADD CONSTRAINT chat_message_product_ref_uid_fkey FOREIGN KEY (product_ref_uid) REFERENCES public.product(product_uid) ON DELETE SET NULL;
ALTER TABLE ONLY public.chat_message
    ADD CONSTRAINT chat_message_receiver_uid_fkey FOREIGN KEY (receiver_uid) REFERENCES public.users(uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.chat_message
    ADD CONSTRAINT chat_message_sender_uid_fkey FOREIGN KEY (sender_uid) REFERENCES public.users(uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.chat_message
    ADD CONSTRAINT chat_message_shop_uid_fkey FOREIGN KEY (shop_uid) REFERENCES public.shop(shop_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.comment_reaction
    ADD CONSTRAINT comment_reaction_comment_uid_fkey FOREIGN KEY (comment_uid) REFERENCES public.product_comment(comment_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.comment_reaction
    ADD CONSTRAINT comment_reaction_user_uid_fkey FOREIGN KEY (user_uid) REFERENCES public.users(uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.commission_change
    ADD CONSTRAINT commission_change_shop_uid_fkey FOREIGN KEY (shop_uid) REFERENCES public.shop(shop_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.event_interest
    ADD CONSTRAINT event_interest_event_uid_fkey FOREIGN KEY (event_uid) REFERENCES public.campus_event(event_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.event_interest
    ADD CONSTRAINT event_interest_user_uid_fkey FOREIGN KEY (user_uid) REFERENCES public.users(uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.event_product
    ADD CONSTRAINT event_product_event_uid_fkey FOREIGN KEY (event_uid) REFERENCES public.campus_event(event_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.event_product
    ADD CONSTRAINT event_product_product_uid_fkey FOREIGN KEY (product_uid) REFERENCES public.product(product_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.event_product
    ADD CONSTRAINT event_product_shop_uid_fkey FOREIGN KEY (shop_uid) REFERENCES public.shop(shop_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.notification
    ADD CONSTRAINT notification_shop_uid_fkey FOREIGN KEY (shop_uid) REFERENCES public.shop(shop_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.notification
    ADD CONSTRAINT notification_user_uid_fkey FOREIGN KEY (user_uid) REFERENCES public.users(uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.order_request
    ADD CONSTRAINT order_request_buyer_uid_fkey FOREIGN KEY (buyer_uid) REFERENCES public.users(uid) ON DELETE SET NULL;
ALTER TABLE ONLY public.order_request_item
    ADD CONSTRAINT order_request_item_order_uid_fkey FOREIGN KEY (order_uid) REFERENCES public.order_request(order_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.order_request_item
    ADD CONSTRAINT order_request_item_product_uid_fkey FOREIGN KEY (product_uid) REFERENCES public.product(product_uid) ON DELETE SET NULL;
ALTER TABLE ONLY public.order_request
    ADD CONSTRAINT order_request_shop_uid_fkey FOREIGN KEY (shop_uid) REFERENCES public.shop(shop_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.otp
    ADD CONSTRAINT otp_user_uid_fkey FOREIGN KEY (user_uid) REFERENCES public.users(uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.partner_university
    ADD CONSTRAINT partner_university_requested_by_fkey FOREIGN KEY (requested_by) REFERENCES public.users(uid) ON DELETE SET NULL;
ALTER TABLE ONLY public.platform_payment
    ADD CONSTRAINT platform_payment_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES public.users(uid) ON DELETE SET NULL;
ALTER TABLE ONLY public.platform_payment
    ADD CONSTRAINT platform_payment_shop_uid_fkey FOREIGN KEY (shop_uid) REFERENCES public.shop(shop_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.product_comment
    ADD CONSTRAINT product_comment_author_uid_fkey FOREIGN KEY (author_uid) REFERENCES public.users(uid) ON DELETE SET NULL;
ALTER TABLE ONLY public.product_comment
    ADD CONSTRAINT product_comment_parent_comment_uid_fkey FOREIGN KEY (parent_comment_uid) REFERENCES public.product_comment(comment_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.product_comment
    ADD CONSTRAINT product_comment_product_uid_fkey FOREIGN KEY (product_uid) REFERENCES public.product(product_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.product_image
    ADD CONSTRAINT product_image_product_uid_fkey FOREIGN KEY (product_uid) REFERENCES public.product(product_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.product_reaction
    ADD CONSTRAINT product_reaction_product_uid_fkey FOREIGN KEY (product_uid) REFERENCES public.product(product_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.product_reaction
    ADD CONSTRAINT product_reaction_user_uid_fkey FOREIGN KEY (user_uid) REFERENCES public.users(uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.product_review
    ADD CONSTRAINT product_review_product_uid_fkey FOREIGN KEY (product_uid) REFERENCES public.product(product_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.product_review
    ADD CONSTRAINT product_review_user_uid_fkey FOREIGN KEY (user_uid) REFERENCES public.users(uid) ON DELETE SET NULL;
ALTER TABLE ONLY public.product_save
    ADD CONSTRAINT product_save_product_uid_fkey FOREIGN KEY (product_uid) REFERENCES public.product(product_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.product_save
    ADD CONSTRAINT product_save_user_uid_fkey FOREIGN KEY (user_uid) REFERENCES public.users(uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.product
    ADD CONSTRAINT product_shop_uid_fkey FOREIGN KEY (shop_uid) REFERENCES public.shop(shop_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.report
    ADD CONSTRAINT report_product_uid_fkey FOREIGN KEY (product_uid) REFERENCES public.product(product_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.report
    ADD CONSTRAINT report_reporter_uid_fkey FOREIGN KEY (reporter_uid) REFERENCES public.users(uid) ON DELETE SET NULL;
ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_active_shop_uid_fkey FOREIGN KEY (active_shop_uid) REFERENCES public.shop(shop_uid) ON DELETE SET NULL;
ALTER TABLE ONLY public.session
    ADD CONSTRAINT session_user_uid_fkey FOREIGN KEY (user_uid) REFERENCES public.users(uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.shop_follow
    ADD CONSTRAINT shop_follow_shop_uid_fkey FOREIGN KEY (shop_uid) REFERENCES public.shop(shop_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.shop_follow
    ADD CONSTRAINT shop_follow_user_uid_fkey FOREIGN KEY (user_uid) REFERENCES public.users(uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.shop_join_university
    ADD CONSTRAINT shop_join_university_shop_uid_fkey FOREIGN KEY (shop_uid) REFERENCES public.shop(shop_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.shop_join_university
    ADD CONSTRAINT shop_join_university_university_uid_fkey FOREIGN KEY (university_uid) REFERENCES public.partner_university(university_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.shop
    ADD CONSTRAINT shop_owner_uid_fkey FOREIGN KEY (owner_uid) REFERENCES public.users(uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.university_favorite
    ADD CONSTRAINT university_favorite_university_uid_fkey FOREIGN KEY (university_uid) REFERENCES public.partner_university(university_uid) ON DELETE CASCADE;
ALTER TABLE ONLY public.university_favorite
    ADD CONSTRAINT university_favorite_user_uid_fkey FOREIGN KEY (user_uid) REFERENCES public.users(uid) ON DELETE CASCADE;

-- The default Nashwa fee for shops without their own rate
INSERT INTO public.platform_setting (key, value) VALUES ('default_commission_percent', '5')
  ON CONFLICT (key) DO NOTHING;
